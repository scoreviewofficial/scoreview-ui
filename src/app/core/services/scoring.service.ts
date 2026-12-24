import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { StorageService } from './storage.service';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { Match, MatchResult } from '../models/match.model';
import {
  BallEvent,
  ExtraType,
  DismissalType,
  WicketDetails,
  BattingScorecardItem,
  BowlingScorecardItem,
  Innings
} from '../models/scoring.model';
import { Player } from '../models/player.model';
import { PointsTableEntry, Tournament } from '../models/tournament.model';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map, switchMap } from 'rxjs/operators';
import type { BackendScoreboardDto } from './match.service';

export interface RecordBallPayload {
  matchId: string;
  runsBat: number;
  runsExtra: number;
  extraType: ExtraType;
  isBoundaryFour?: boolean;
  isBoundarySix?: boolean;
  isWicket?: boolean;
  wicket?: {
    type: DismissalType;
    playerOutId: string;
    fielderId?: string;
    newBatterId?: string;
  };
  customCommentary?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ScoringService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  // Helper conversions
  ballsToOversString(legalBalls: number): string {
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    return `${overs}.${balls}`;
  }

  ballsToOversDecimal(legalBalls: number): number {
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    return Number(`${overs}.${balls}`);
  }

  oversToBalls(oversDecimal: number): number {
    const parts = oversDecimal.toString().split('.');
    const overs = parseInt(parts[0] || '0', 10);
    const balls = parseInt(parts[1] || '0', 10);
    return overs * 6 + balls;
  }

  recordBall(
    payload: RecordBallPayload,
    onOptimistic?: (optimisticMatch: Match) => void,
    fallbackMatch?: Match
  ): Observable<Match> {
    const allMatches = [...this.storage.matches()];
    let matchIndex = allMatches.findIndex((m) => m.id === payload.matchId);
    if (matchIndex === -1 && fallbackMatch) {
      allMatches.push(JSON.parse(JSON.stringify(fallbackMatch)) as Match);
      matchIndex = allMatches.length - 1;
      this.storage.saveMatches(allMatches);
    }
    if (matchIndex === -1) {
      return throwError(() => new Error('Match not found. Please refresh the page.'));
    }

    // Keep clean rollback snapshot before applying optimistic local update
    const rollbackSnapshot = JSON.parse(JSON.stringify(allMatches[matchIndex])) as Match;

    // Clone match (keeping each ball's own 1-level snapshot intact for multi-ball undo)
    const match = JSON.parse(JSON.stringify(allMatches[matchIndex])) as Match;
    if (fallbackMatch) {
      match.currentStrikerId = match.currentStrikerId || fallbackMatch.currentStrikerId;
      match.currentNonStrikerId = match.currentNonStrikerId || fallbackMatch.currentNonStrikerId;
      match.currentBowlerId = match.currentBowlerId || fallbackMatch.currentBowlerId;
    }
    const inningsIndex = match.currentInningsNumber - 1;
    const currentInnings = match.innings[inningsIndex];

    // Snapshot state WITHOUT nested stateSnapshots to prevent exponential O(2^N) memory growth
    // that previously froze the browser and blocked API calls after ~2 overs.
    const stateSnapshot = JSON.stringify({
      currentInningsNumber: match.currentInningsNumber,
      currentStrikerId: match.currentStrikerId,
      currentNonStrikerId: match.currentNonStrikerId,
      currentBowlerId: match.currentBowlerId,
      status: match.status,
      result: match.result,
      innings: match.innings.map((inn) => ({
        ...inn,
        ballEvents: inn.ballEvents.map(({ stateSnapshot: _s, ...b }) => b),
      })),
    });

    const isLegalBall =
      payload.extraType !== 'wide' &&
      payload.extraType !== 'no-ball' &&
      payload.extraType !== 'penalty';
    const totalRunsThisBall = payload.runsBat + payload.runsExtra;

    // Resolve Player references (fallback to scorecard names if storage.players() is stale/empty after idle/refresh)
    const allPlayers = this.storage.players();
    const resolvePlayer = (id: string | undefined, role: 'batter' | 'bowler'): Player | null => {
      if (!id) return null;
      const found = allPlayers.find((p) => p.id === id);
      if (found) return found;
      const fromCard =
        role === 'batter'
          ? currentInnings.battingScores.find((b) => b.playerId === id)?.playerName
          : currentInnings.bowlingScores.find((b) => b.playerId === id)?.playerName;
      return {
        id,
        fullName: fromCard || (role === 'batter' ? 'Batter' : 'Bowler'),
        role: role === 'bowler' ? 'Bowler' : 'Batsman',
      } as Player;
    };

    const striker = resolvePlayer(match.currentStrikerId, 'batter');
    const nonStriker = resolvePlayer(match.currentNonStrikerId, 'batter');
    const bowler = resolvePlayer(match.currentBowlerId, 'bowler');

    if (!striker || !nonStriker || !bowler) {
      return throwError(() => new Error('Striker, Non-striker or Bowler is not selected.'));
    }

    // Ensure batting scorecard entries exist
    let strikerCard = currentInnings.battingScores.find((b) => b.playerId === striker.id);
    if (!strikerCard) {
      strikerCard = {
        playerId: striker.id,
        playerName: striker.fullName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isCurrentlyBatting: true,
        isStriker: true,
        order: currentInnings.battingScores.length + 1
      };
      currentInnings.battingScores.push(strikerCard);
    }

    let nonStrikerCard = currentInnings.battingScores.find((b) => b.playerId === nonStriker.id);
    if (!nonStrikerCard) {
      nonStrikerCard = {
        playerId: nonStriker.id,
        playerName: nonStriker.fullName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isCurrentlyBatting: true,
        isStriker: false,
        order: currentInnings.battingScores.length + 1
      };
      currentInnings.battingScores.push(nonStrikerCard);
    }

    // Ensure bowler scorecard entry exists
    let bowlerCard = currentInnings.bowlingScores.find((b) => b.playerId === bowler.id);
    if (!bowlerCard) {
      bowlerCard = {
        playerId: bowler.id,
        playerName: bowler.fullName,
        overs: 0,
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        dots: 0,
        isCurrentlyBowling: true
      };
      currentInnings.bowlingScores.push(bowlerCard);
    }

    // Mark current bowling status
    currentInnings.bowlingScores.forEach((b) => (b.isCurrentlyBowling = b.playerId === bowler.id));

    // 1. Update Innings Total & Extras
    currentInnings.totalRuns += totalRunsThisBall;
    if (payload.extraType === 'wide') {
      currentInnings.extras.wides += payload.runsExtra;
      bowlerCard.wides++;
    } else if (payload.extraType === 'no-ball') {
      currentInnings.extras.noBalls += payload.runsExtra;
      bowlerCard.noBalls++;
    } else if (payload.extraType === 'bye') {
      currentInnings.extras.byes += payload.runsExtra;
    } else if (payload.extraType === 'leg-bye') {
      currentInnings.extras.legByes += payload.runsExtra;
    } else if (payload.extraType === 'penalty') {
      currentInnings.extras.penalty += payload.runsExtra;
    }
    currentInnings.extras.total =
      currentInnings.extras.wides +
      currentInnings.extras.noBalls +
      currentInnings.extras.byes +
      currentInnings.extras.legByes +
      currentInnings.extras.penalty;

    // 2. Update Legal Balls & Overs
    if (isLegalBall) {
      currentInnings.legalBalls++;
      bowlerCard.balls++;
      currentInnings.overs = this.ballsToOversDecimal(currentInnings.legalBalls);
      bowlerCard.overs = this.ballsToOversDecimal(bowlerCard.balls);
    }

    // 3. Update Batter Stats
    // Wide and penalty do not count as a ball faced; no-ball does
    if (payload.extraType !== 'wide' && payload.extraType !== 'penalty') {
      strikerCard.balls++;
    }
    strikerCard.runs += payload.runsBat;
    if (payload.isBoundaryFour || payload.runsBat === 4) {
      strikerCard.fours++;
    }
    if (payload.isBoundarySix || payload.runsBat === 6) {
      strikerCard.sixes++;
    }
    strikerCard.strikeRate =
      strikerCard.balls > 0
        ? Number(((strikerCard.runs / strikerCard.balls) * 100).toFixed(2))
        : 0;

    // 4. Update Bowler Stats
    // Byes, leg-byes, and penalties are NOT charged to bowler
    const runsChargedToBowler =
      payload.runsBat +
      (payload.extraType === 'wide' || payload.extraType === 'no-ball' ? payload.runsExtra : 0);
    bowlerCard.runs += runsChargedToBowler;

    if (totalRunsThisBall === 0 && isLegalBall && !payload.isWicket) {
      bowlerCard.dots++;
    }

    bowlerCard.economy =
      bowlerCard.balls > 0
        ? Number(((bowlerCard.runs / bowlerCard.balls) * 6).toFixed(2))
        : 0;

    // 5. Handle Wicket
    let wicketDetails: WicketDetails | undefined;
    if (payload.isWicket && payload.wicket) {
      const isRetiredHurt = payload.wicket.type === 'retired-hurt';
      if (!isRetiredHurt) {
        currentInnings.wickets++;
      }
      const playerOut = allPlayers.find((p) => p.id === payload.wicket?.playerOutId) || striker;
      const fielder = allPlayers.find((p) => p.id === payload.wicket?.fielderId);

      // Bowler gets credit unless run-out or obstructing
      const isBowlerWicket =
        payload.wicket.type !== 'run-out' &&
        payload.wicket.type !== 'obstructing-the-field' &&
        payload.wicket.type !== 'retired-hurt' &&
        payload.wicket.type !== 'retired-out';

      if (isBowlerWicket) {
        bowlerCard.wickets++;
      }

      let dismissalStr = '';
      if (payload.wicket.type === 'bowled') {
        dismissalStr = `b ${bowler.fullName}`;
      } else if (payload.wicket.type === 'caught') {
        dismissalStr = fielder ? `c ${fielder.fullName} b ${bowler.fullName}` : `c & b ${bowler.fullName}`;
      } else if (payload.wicket.type === 'lbw') {
        dismissalStr = `lbw b ${bowler.fullName}`;
      } else if (payload.wicket.type === 'stumped') {
        dismissalStr = fielder ? `st ${fielder.fullName} b ${bowler.fullName}` : `st b ${bowler.fullName}`;
      } else if (payload.wicket.type === 'run-out') {
        dismissalStr = fielder ? `run out (${fielder.fullName})` : `run out`;
      } else if (payload.wicket.type === 'hit-wicket') {
        dismissalStr = `hit wicket b ${bowler.fullName}`;
      } else {
        dismissalStr = payload.wicket.type;
      }

      // Update batter scorecard
      const outCard = currentInnings.battingScores.find((b) => b.playerId === playerOut.id);
      if (outCard) {
        outCard.isOut = !isRetiredHurt;
        outCard.isCurrentlyBatting = false;
        outCard.dismissal = isRetiredHurt ? 'retired hurt' : dismissalStr;
      }

      if (!isRetiredHurt) {
        currentInnings.fallOfWickets.push({
          wicketNumber: currentInnings.wickets,
          runs: currentInnings.totalRuns,
          overs: this.ballsToOversString(currentInnings.legalBalls),
          playerOutName: playerOut.fullName,
          playerId: playerOut.id
        });
      }

      wicketDetails = {
        type: payload.wicket.type,
        playerOutId: playerOut.id,
        playerOutName: playerOut.fullName,
        bowlerId: bowler.id,
        bowlerName: bowler.fullName,
        fielderId: fielder?.id,
        fielderName: fielder?.fullName,
        commentary: dismissalStr
      };

      // Assign incoming batter if specified
      if (payload.wicket.newBatterId) {
        const newBatter = allPlayers.find((p) => p.id === payload.wicket!.newBatterId);
        if (newBatter) {
          const newCard: BattingScorecardItem = {
            playerId: newBatter.id,
            playerName: newBatter.fullName,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            isOut: false,
            isCurrentlyBatting: true,
            isStriker: true,
            order: currentInnings.battingScores.length + 1
          };
          currentInnings.battingScores.push(newCard);

          if (playerOut.id === match.currentStrikerId) {
            match.currentStrikerId = newBatter.id;
          } else {
            match.currentNonStrikerId = newBatter.id;
          }
        }
      }
    }

    // 6. Generate Commentary & Display Ball
    let displayBall = `${payload.runsBat}`;
    let comm = payload.customCommentary;
    if (!comm) {
      if (payload.isWicket) {
        comm = `WICKET! ${wicketDetails?.playerOutName} dismissed (${wicketDetails?.commentary})! What a pivotal breakthrough!`;
        displayBall = 'W';
      } else if (payload.isBoundarySix || payload.runsBat === 6) {
        comm = `SIX! Colossal strike by ${striker.fullName}! Clears the boundary ropes with authority!`;
        displayBall = '6';
      } else if (payload.isBoundaryFour || payload.runsBat === 4) {
        comm = `FOUR! Glorious stroke by ${striker.fullName}, pierces the gap and races away to the fence!`;
        displayBall = '4';
      } else if (payload.extraType === 'wide') {
        comm = `Wide ball! Way outside off from ${bowler.fullName}. Umpire signals wide.`;
        displayBall = payload.runsExtra > 1 ? `${payload.runsExtra}Wd` : 'Wd';
      } else if (payload.extraType === 'no-ball') {
        comm = `No Ball! Overstepped by ${bowler.fullName}. Free hit coming up!`;
        displayBall = payload.runsBat > 0 ? `${payload.runsBat}Nb` : 'Nb';
      } else if (payload.extraType === 'bye') {
        comm = `Bye! ${payload.runsExtra} run(s) taken as wicketkeeper misses.`;
        displayBall = `${payload.runsExtra}B`;
      } else if (payload.extraType === 'leg-bye') {
        comm = `Leg Bye! Glanced off the pad for ${payload.runsExtra} run(s).`;
        displayBall = `${payload.runsExtra}Lb`;
      } else if (payload.extraType === 'penalty') {
        comm = `Penalty! ${payload.runsExtra} run(s) awarded.`;
        displayBall = `${payload.runsExtra}P`;
      } else if (payload.runsBat === 0) {
        comm = `Dot ball. Good tight line and length by ${bowler.fullName}. Defended back.`;
        displayBall = '0';
      } else {
        comm = `${payload.runsBat} run(s). ${striker.fullName} pushes into the outfield and rotates strike.`;
      }
    }

    // Over number and ball count
    const completedOvers = Math.floor((currentInnings.legalBalls - (isLegalBall ? 1 : 0)) / 6);
    const ballInCurrentOver = ((currentInnings.legalBalls - (isLegalBall ? 1 : 0)) % 6) + 1;

    const ballEvent: BallEvent = {
      id: 'be_' + Date.now(),
      matchId: match.id,
      inningsNumber: match.currentInningsNumber,
      overNumber: completedOvers,
      ballInOver: ballInCurrentOver,
      strikerId: striker.id,
      strikerName: striker.fullName,
      nonStrikerId: nonStriker.id,
      nonStrikerName: nonStriker.fullName,
      bowlerId: bowler.id,
      bowlerName: bowler.fullName,
      runsBat: payload.runsBat,
      runsExtra: payload.runsExtra,
      extraType: payload.extraType,
      isLegalBall,
      isBoundaryFour: !!payload.isBoundaryFour || payload.runsBat === 4,
      isBoundarySix: !!payload.isBoundarySix || payload.runsBat === 6,
      isWicket: !!payload.isWicket,
      wicket: wicketDetails,
      commentary: comm,
      displayBall,
      timestamp: new Date().toISOString(),
      stateSnapshot
    };

    currentInnings.ballEvents.unshift(ballEvent);

    // 7. Strike Rotation
    // Odd runs on bat or byes/leg-byes cause strike change
    const strikeRuns = payload.runsBat + (payload.extraType === 'bye' || payload.extraType === 'leg-bye' ? payload.runsExtra : 0);
    if (strikeRuns % 2 !== 0) {
      // Swap striker and non-striker
      const temp = match.currentStrikerId;
      match.currentStrikerId = match.currentNonStrikerId;
      match.currentNonStrikerId = temp;
    }

    // Over Completion Check (6 legal balls)
    const isOverComplete = isLegalBall && currentInnings.legalBalls % 6 === 0;
    if (isOverComplete) {
      // Strike changes at end of over
      const temp = match.currentStrikerId;
      match.currentStrikerId = match.currentNonStrikerId;
      match.currentNonStrikerId = temp;

      // Maiden over calculation for bowler
      const ballsInOver = currentInnings.ballEvents.filter(
        (b) => b.inningsNumber === match.currentInningsNumber && b.overNumber === completedOvers
      );
      const runsInOver = ballsInOver.reduce((sum, b) => sum + b.runsBat + (b.extraType === 'wide' || b.extraType === 'no-ball' ? b.runsExtra : 0), 0);
      if (runsInOver === 0) {
        bowlerCard.maidens++;
      }
    }

    // Update isStriker indicators in scorecard
    currentInnings.battingScores.forEach((b) => {
      b.isStriker = b.playerId === match.currentStrikerId;
    });

    // 8. Innings & Match Completion Checks
    const maxBallsAllowed = match.totalOvers * 6;
    const isAllOut = currentInnings.wickets >= 10;
    const isOversFinished = currentInnings.legalBalls >= maxBallsAllowed;

    if (match.currentInningsNumber === 1) {
      if (isAllOut || isOversFinished) {
        currentInnings.isCompleted = true;
        match.status = 'Innings Break';
        // Set target for 2nd innings
        const target = currentInnings.totalRuns + 1;
        match.innings[1].target = target;
      }
    } else {
      // 2nd Innings
      const target = currentInnings.target || (match.innings[0].totalRuns + 1);
      const targetReached = currentInnings.totalRuns >= target;

      if (targetReached || isAllOut || isOversFinished) {
        currentInnings.isCompleted = true;
        match.status = 'Completed';

        // Determine result
        let result: MatchResult;
        if (targetReached) {
          const wicketsRemaining = 10 - currentInnings.wickets;
          const ballsRemaining = maxBallsAllowed - currentInnings.legalBalls;
          result = {
            winnerId: currentInnings.battingTeamId,
            winnerName: currentInnings.battingTeamName,
            margin: `Won by ${wicketsRemaining} wicket${wicketsRemaining > 1 ? 's' : ''} (${ballsRemaining} balls left)`,
            summary: `${currentInnings.battingTeamName} chased down the target of ${target} in ${this.ballsToOversString(currentInnings.legalBalls)} overs!`,
            completedAt: new Date().toISOString()
          };
        } else if (currentInnings.totalRuns === target - 1) {
          result = {
            isTie: true,
            margin: 'Match Tied (Scores level!)',
            summary: `Thrilling match ends in a historic tie! Both teams scored ${currentInnings.totalRuns} runs.`,
            completedAt: new Date().toISOString()
          };
        } else {
          const runDeficit = (target - 1) - currentInnings.totalRuns;
          result = {
            winnerId: currentInnings.bowlingTeamId,
            winnerName: currentInnings.bowlingTeamName,
            margin: `Won by ${runDeficit} run${runDeficit > 1 ? 's' : ''}`,
            summary: `${currentInnings.bowlingTeamName} defended their total successfully by ${runDeficit} runs!`,
            completedAt: new Date().toISOString()
          };
        }

        // Determine Man of the Match (highest runs or most wickets)
        result.manOfTheMatchName = striker.fullName;
        result.manOfTheMatchId = striker.id;
        match.result = result;

        // Automatically update Tournament Points Table and Team Stats
        this.updateTournamentAndTeamRecords(match);
      }
    }

    // Save locally immediately and push optimistic UI update before network completes
    allMatches[matchIndex] = match;
    this.storage.saveMatches(allMatches);
    onOptimistic?.(match);

    // If this ball ended the innings or completed the match, persist the new status to the backend
    if (match.status === 'Innings Break' || match.status === 'Completed') {
      this.syncMatchStatusToBackend(match);
    }

    const lastEvent = currentInnings.ballEvents[0];
    const apiPayload = {
      matchId: payload.matchId,
      inningsNumber: match.currentInningsNumber,
      overNumber: lastEvent?.overNumber ?? Math.floor(currentInnings.legalBalls / 6),
      ballNumber: lastEvent?.ballInOver ?? ((currentInnings.legalBalls % 6) || 1),
      batsmanId: lastEvent?.strikerId || match.currentStrikerId || null,
      nonStrikerId: lastEvent?.nonStrikerId || match.currentNonStrikerId || null,
      bowlerId: lastEvent?.bowlerId || match.currentBowlerId || null,
      runsScored: payload.runsBat || 0,
      extraRuns: payload.runsExtra || 0,
      extraType: payload.extraType && payload.extraType !== 'none' ? payload.extraType : null,
      isWicket: !!payload.isWicket,
      wicketType: payload.wicket?.type || null,
      dismissedPlayerId: payload.wicket?.playerOutId || null,
      commentaryText: payload.customCommentary || lastEvent?.commentary || null,
      autoGenerateCommentary: !payload.customCommentary
    };

    return this.http.post<any>(API_ENDPOINTS.LIVE_SCORE.RECORD_BALL, apiPayload).pipe(
      switchMap((res) => {
        // Use scoreboard returned by record-ball if present, otherwise fetch latest scoreboard to reconcile
        const returnedSb: BackendScoreboardDto | null =
          res && typeof res === 'object' && ('totalRuns' in res || 'striker' in res || 'innings' in res)
            ? (res as BackendScoreboardDto)
            : res?.scoreboard || null;
        if (returnedSb) {
          return of(this.reconcileWithScoreboard(match, returnedSb));
        }
        return this.http.get<BackendScoreboardDto>(API_ENDPOINTS.LIVE_SCORE.SCOREBOARD(payload.matchId)).pipe(
          map((sb) => (sb ? this.reconcileWithScoreboard(match, sb) : match)),
          catchError(() => of(match))
        );
      }),
      catchError((err) => {
        // Roll back local match state so UI matches server on failure
        const currentAll = this.storage.matches();
        const idx = currentAll.findIndex((m) => m.id === payload.matchId);
        if (idx >= 0) {
          currentAll[idx] = rollbackSnapshot;
          this.storage.saveMatches(currentAll);
        }
        return throwError(() => err);
      })
    );
  }

  private reconcileWithScoreboard(localMatch: Match, sb: BackendScoreboardDto): Match {
    const reconciled = JSON.parse(JSON.stringify(localMatch)) as Match;
    const innIdx = reconciled.currentInningsNumber - 1;
    const inn = reconciled.innings[innIdx];
    if (!inn) return localMatch;

    if (typeof sb.totalRuns === 'number') inn.totalRuns = sb.totalRuns;
    if (typeof sb.totalWickets === 'number') inn.wickets = sb.totalWickets;
    if (typeof sb.currentOvers === 'number') {
      inn.overs = sb.currentOvers;
      inn.legalBalls = this.oversToBalls(sb.currentOvers);
    }
    if (typeof sb.extrasTotal === 'number') inn.extras.total = sb.extrasTotal;

    // Sync striker / nonStriker (auto-swapped on server for odd runs & end-of-over)
    if (sb.striker?.playerId) {
      reconciled.currentStrikerId = sb.striker.playerId;
    }
    if (sb.nonStriker?.playerId) {
      reconciled.currentNonStrikerId = sb.nonStriker.playerId;
    }
    if (sb.currentBowler?.playerId) {
      reconciled.currentBowlerId = sb.currentBowler.playerId;
    }

    const battingList = inn.battingScores.map((b) => ({ ...b, isStriker: false }));
    const upsert = (p: BackendScoreboardDto['striker'], isStriker: boolean) => {
      if (!p?.playerId) return;
      const existingIdx = battingList.findIndex((b) => b.playerId === p.playerId);
      const patch = {
        playerId: p.playerId,
        playerName: p.playerName || (existingIdx >= 0 ? battingList[existingIdx].playerName : 'Batter'),
        runs: p.runsScored ?? 0,
        balls: p.ballsFaced ?? 0,
        fours: p.fours ?? 0,
        sixes: p.sixes ?? 0,
        strikeRate: p.strikeRate ?? 0,
        isOut: !!p.isOut,
        isCurrentlyBatting: !p.isOut,
        isStriker,
        dismissal: p.dismissalType || (existingIdx >= 0 ? battingList[existingIdx].dismissal : undefined),
      };
      if (existingIdx >= 0) {
        battingList[existingIdx] = { ...battingList[existingIdx], ...patch };
      } else {
        battingList.push({ ...patch, order: battingList.length + 1 });
      }
    };
    upsert(sb.striker, true);
    upsert(sb.nonStriker, false);
    inn.battingScores = battingList;

    if (sb.currentBowler?.playerId) {
      const bo = sb.currentBowler;
      const bIdx = inn.bowlingScores.findIndex((b) => b.playerId === bo.playerId);
      const bPatch = {
        playerId: bo.playerId,
        playerName: bo.playerName || (bIdx >= 0 ? inn.bowlingScores[bIdx].playerName : 'Bowler'),
        overs: bo.oversBowled ?? 0,
        balls: bo.legalBallsBowled ?? this.oversToBalls(bo.oversBowled ?? 0),
        maidens: bo.maidenOvers ?? 0,
        runs: bo.runsConceded ?? 0,
        wickets: bo.wicketsTaken ?? 0,
        economy: bo.economyRate ?? 0,
        wides: bo.wides ?? 0,
        noBalls: bo.noBalls ?? 0,
        dots: bIdx >= 0 ? inn.bowlingScores[bIdx].dots : 0,
        isCurrentlyBowling: true,
      };
      inn.bowlingScores.forEach((b) => (b.isCurrentlyBowling = false));
      if (bIdx >= 0) {
        inn.bowlingScores[bIdx] = { ...inn.bowlingScores[bIdx], ...bPatch };
      } else {
        inn.bowlingScores.push(bPatch);
      }
    }

    const allMatches = this.storage.matches();
    const idx = allMatches.findIndex((m) => m.id === reconciled.id);
    if (idx >= 0) {
      allMatches[idx] = reconciled;
      this.storage.saveMatches(allMatches);
    }

    return reconciled;
  }

  undoLastBall(matchId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const matchIndex = allMatches.findIndex((m) => m.id === matchId);
    if (matchIndex === -1) throw new Error('Match not found');

    const match = allMatches[matchIndex];
    const inningsIndex = match.currentInningsNumber - 1;
    const currentInnings = match.innings[inningsIndex];

    if (!currentInnings.ballEvents || currentInnings.ballEvents.length === 0) {
      throw new Error('No balls to undo in current innings.');
    }

    const lastBall = currentInnings.ballEvents[0];
    if (lastBall.stateSnapshot) {
      const restored = JSON.parse(lastBall.stateSnapshot);
      match.currentInningsNumber = restored.currentInningsNumber;
      match.currentStrikerId = restored.currentStrikerId;
      match.currentNonStrikerId = restored.currentNonStrikerId;
      match.currentBowlerId = restored.currentBowlerId;
      match.status = restored.status;
      match.result = restored.result;
      match.innings = restored.innings;

      allMatches[matchIndex] = match;
      this.storage.saveMatches(allMatches);
      return of(match).pipe(delay(100));
    }

    return of(match);
  }

  swapStrike(matchId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    const temp = match.currentStrikerId;
    match.currentStrikerId = match.currentNonStrikerId;
    match.currentNonStrikerId = temp;

    // Update isStriker flag in scorecard
    const currentInnings = match.innings[match.currentInningsNumber - 1];
    currentInnings.battingScores.forEach((b) => {
      b.isStriker = b.playerId === match.currentStrikerId;
    });

    this.storage.saveMatches(allMatches);
    return of(match);
  }

  changeBowler(matchId: string, newBowlerId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    const newBowler = this.storage.players().find((p) => p.id === newBowlerId);
    if (!newBowler) throw new Error('Bowler not found');

    match.currentBowlerId = newBowlerId;
    const currentInnings = match.innings[match.currentInningsNumber - 1];

    let bowlerCard = currentInnings.bowlingScores.find((b) => b.playerId === newBowlerId);
    if (!bowlerCard) {
      bowlerCard = {
        playerId: newBowler.id,
        playerName: newBowler.fullName,
        overs: 0,
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        dots: 0,
        isCurrentlyBowling: true
      };
      currentInnings.bowlingScores.push(bowlerCard);
    }

    currentInnings.bowlingScores.forEach((b) => {
      b.isCurrentlyBowling = b.playerId === newBowlerId;
    });

    this.storage.saveMatches(allMatches);
    return of(match);
  }

  startSecondInnings(matchId: string, strikerId: string, nonStrikerId: string, bowlerId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    match.currentInningsNumber = 2;
    match.status = 'Live';
    match.currentStrikerId = strikerId;
    match.currentNonStrikerId = nonStrikerId;
    match.currentBowlerId = bowlerId;

    const innings2 = match.innings[1];
    const target = match.innings[0].totalRuns + 1;
    innings2.target = target;

    const allPlayers = this.storage.players();
    const striker = allPlayers.find((p) => p.id === strikerId);
    const nonStriker = allPlayers.find((p) => p.id === nonStrikerId);
    const bowler = allPlayers.find((p) => p.id === bowlerId);

    if (striker && !innings2.battingScores.some((b) => b.playerId === strikerId)) {
      innings2.battingScores.push({
        playerId: striker.id,
        playerName: striker.fullName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isCurrentlyBatting: true,
        isStriker: true,
        order: 1
      });
    }

    if (nonStriker && !innings2.battingScores.some((b) => b.playerId === nonStrikerId)) {
      innings2.battingScores.push({
        playerId: nonStriker.id,
        playerName: nonStriker.fullName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isCurrentlyBatting: true,
        isStriker: false,
        order: 2
      });
    }

    if (bowler && !innings2.bowlingScores.some((b) => b.playerId === bowlerId)) {
      innings2.bowlingScores.push({
        playerId: bowler.id,
        playerName: bowler.fullName,
        overs: 0,
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
        dots: 0,
        isCurrentlyBowling: true
      });
    }

    this.storage.saveMatches(allMatches);
    this.syncMatchStatusToBackend(match);
    return of(match);
  }

  endInnings(matchId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const matchIndex = allMatches.findIndex((m) => m.id === matchId);
    if (matchIndex === -1) throw new Error('Match not found');

    const match = JSON.parse(JSON.stringify(allMatches[matchIndex])) as Match;
    const currentInnings = match.innings[match.currentInningsNumber - 1];
    currentInnings.isCompleted = true;
    currentInnings.declared = true;

    if (match.currentInningsNumber === 1) {
      match.status = 'Innings Break';
      match.innings[1].target = currentInnings.totalRuns + 1;
    } else {
      match.status = 'Completed';
      const target = currentInnings.target || match.innings[0].totalRuns + 1;
      const battingWon = currentInnings.totalRuns >= target;
      const tied = currentInnings.totalRuns === target - 1;
      if (battingWon) {
        const wicketsRemaining = 10 - currentInnings.wickets;
        match.result = {
          winnerId: currentInnings.battingTeamId,
          winnerName: currentInnings.battingTeamName,
          margin: `Won by ${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'}`,
          summary: `${currentInnings.battingTeamName} won the match.`,
          completedAt: new Date().toISOString()
        };
      } else if (tied) {
        match.result = {
          isTie: true,
          margin: 'Match Tied',
          summary: `Match tied. Both teams scored ${currentInnings.totalRuns}.`,
          completedAt: new Date().toISOString()
        };
      } else {
        const runDeficit = target - 1 - currentInnings.totalRuns;
        match.result = {
          winnerId: currentInnings.bowlingTeamId,
          winnerName: currentInnings.bowlingTeamName,
          margin: `Won by ${runDeficit} run${runDeficit === 1 ? '' : 's'}`,
          summary: `${currentInnings.bowlingTeamName} won by ${runDeficit} runs.`,
          completedAt: new Date().toISOString()
        };
      }
      this.updateTournamentAndTeamRecords(match);
    }

    allMatches[matchIndex] = match;
    this.storage.saveMatches(allMatches);
    this.syncMatchStatusToBackend(match);
    return of(match);
  }

  changeBatter(matchId: string, role: 'striker' | 'non-striker', newBatterId: string): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    const newBatter = this.storage.players().find((p) => p.id === newBatterId);
    if (!newBatter) throw new Error('Batter not found');

    if (role === 'striker') {
      match.currentStrikerId = newBatterId;
    } else {
      match.currentNonStrikerId = newBatterId;
    }

    const currentInnings = match.innings[match.currentInningsNumber - 1];
    let card = currentInnings.battingScores.find((b) => b.playerId === newBatterId);
    if (!card) {
      card = {
        playerId: newBatter.id,
        playerName: newBatter.fullName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isCurrentlyBatting: true,
        isStriker: role === 'striker',
        order: currentInnings.battingScores.length + 1
      };
      currentInnings.battingScores.push(card);
    } else {
      card.isCurrentlyBatting = true;
      card.isOut = false;
    }

    currentInnings.battingScores.forEach((b) => {
      b.isStriker = b.playerId === match.currentStrikerId;
      if (b.playerId !== match.currentStrikerId && b.playerId !== match.currentNonStrikerId && !b.isOut) {
        b.isCurrentlyBatting = false;
      }
    });

    this.storage.saveMatches(allMatches);
    return of(match);
  }

  updateToss(matchId: string, winnerId: string, decision: 'bat' | 'bowl'): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    const winnerName = winnerId === match.teamAId ? match.teamAName : match.teamBName;
    match.toss = { winnerId, winnerName, decision };

    const hasBalls = match.innings[0].ballEvents.length > 0 || match.innings[1].ballEvents.length > 0;
    if (!hasBalls) {
      const teamABatsFirst =
        (winnerId === match.teamAId && decision === 'bat') ||
        (winnerId === match.teamBId && decision === 'bowl');

      const firstBatId = teamABatsFirst ? match.teamAId : match.teamBId;
      const firstBatName = teamABatsFirst ? match.teamAName : match.teamBName;
      const firstBowlId = teamABatsFirst ? match.teamBId : match.teamAId;
      const firstBowlName = teamABatsFirst ? match.teamBName : match.teamAName;

      match.innings[0].battingTeamId = firstBatId;
      match.innings[0].battingTeamName = firstBatName;
      match.innings[0].bowlingTeamId = firstBowlId;
      match.innings[0].bowlingTeamName = firstBowlName;

      match.innings[1].battingTeamId = firstBowlId;
      match.innings[1].battingTeamName = firstBowlName;
      match.innings[1].bowlingTeamId = firstBatId;
      match.innings[1].bowlingTeamName = firstBatName;

      // Clear openers so scorer selects from the updated batting/bowling teams
      match.currentStrikerId = undefined;
      match.currentNonStrikerId = undefined;
      match.currentBowlerId = undefined;
    }

    this.storage.saveMatches(allMatches);
    return of(match);
  }

  updateTotalOvers(matchId: string, totalOvers: number): Observable<Match> {
    const allMatches = this.storage.matches();
    const match = allMatches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found');

    if (totalOvers > 0) {
      match.totalOvers = totalOvers;
      this.storage.saveMatches(allMatches);
    }
    return of(match);
  }

  abandonMatch(matchId: string, reason = 'Match abandoned / No result'): Observable<Match> {
    const allMatches = this.storage.matches();
    const matchIndex = allMatches.findIndex((m) => m.id === matchId);
    if (matchIndex === -1) throw new Error('Match not found');

    const match = JSON.parse(JSON.stringify(allMatches[matchIndex])) as Match;
    match.status = 'Abandoned';
    match.result = {
      isNoResult: true,
      margin: 'No Result',
      summary: reason,
      completedAt: new Date().toISOString()
    };

    allMatches[matchIndex] = match;
    this.storage.saveMatches(allMatches);
    this.syncMatchStatusToBackend(match);
    return of(match);
  }

  private syncMatchStatusToBackend(match: Match): void {
    this.http
      .get<Record<string, unknown>>(API_ENDPOINTS.MATCHES.BY_ID(match.id))
      .pipe(catchError(() => of(null)))
      .subscribe((existing) => {
        if (!existing) return;
        const req = {
          id: match.id,
          tournamentId: existing['tournamentId'] ?? match.tournamentId,
          tournamentGroupId: existing['tournamentGroupId'] ?? null,
          tournamentRoundId: existing['tournamentRoundId'] ?? null,
          groundId: existing['groundId'],
          teamAId: existing['teamAId'] ?? match.teamAId,
          teamBId: existing['teamBId'] ?? match.teamBId,
          matchName: existing['matchName'] ?? match.title,
          matchNumber: existing['matchNumber'] ?? 1,
          matchDate: existing['matchDate'] ?? new Date().toISOString(),
          startTime: existing['startTime'] ?? match.scheduledTime,
          totalOvers: match.totalOvers ?? existing['totalOvers'],
          matchStatus: match.status,
        };
        this.http
          .put(API_ENDPOINTS.MATCHES.BY_ID(match.id), req, { responseType: 'text' })
          .pipe(catchError(() => of('')))
          .subscribe();
      });
  }

  private updateTournamentAndTeamRecords(match: Match): void {
    if (!match.result) return;

    // 1. Update Tournament Points Table
    if (match.tournamentId) {
      const tournaments = this.storage.tournaments();
      const tour = tournaments.find((t) => t.id === match.tournamentId);
      if (tour) {
        const inn1 = match.innings[0];
        const inn2 = match.innings[1];

        // Team 1 Points Table entry
        let entryA = tour.pointsTable.find((e) => e.teamId === inn1.battingTeamId);
        let entryB = tour.pointsTable.find((e) => e.teamId === inn2.battingTeamId);

        if (entryA && entryB) {
          entryA.matchesPlayed++;
          entryB.matchesPlayed++;

          entryA.runsFor += inn1.totalRuns;
          entryA.oversFor += inn1.overs;
          entryA.runsAgainst += inn2.totalRuns;
          entryA.oversAgainst += inn2.overs;

          entryB.runsFor += inn2.totalRuns;
          entryB.oversFor += inn2.overs;
          entryB.runsAgainst += inn1.totalRuns;
          entryB.oversAgainst += inn1.overs;

          if (match.result.isTie) {
            entryA.ties++;
            entryB.ties++;
            entryA.points += tour.rules.pointsForTie;
            entryB.points += tour.rules.pointsForTie;
            entryA.form?.push('T');
            entryB.form?.push('T');
          } else if (match.result.winnerId === entryA.teamId) {
            entryA.wins++;
            entryB.losses++;
            entryA.points += tour.rules.pointsForWin;
            entryA.form?.push('W');
            entryB.form?.push('L');
          } else {
            entryB.wins++;
            entryA.losses++;
            entryB.points += tour.rules.pointsForWin;
            entryB.form?.push('W');
            entryA.form?.push('L');
          }

          // Calculate NRR: (Runs For / Overs For) - (Runs Against / Overs Against)
          if (entryA.oversFor > 0 && entryA.oversAgainst > 0) {
            const runRateFor = entryA.runsFor / entryA.oversFor;
            const runRateAgainst = entryA.runsAgainst / entryA.oversAgainst;
            entryA.netRunRate = Number((runRateFor - runRateAgainst).toFixed(3));
          }
          if (entryB.oversFor > 0 && entryB.oversAgainst > 0) {
            const runRateFor = entryB.runsFor / entryB.oversFor;
            const runRateAgainst = entryB.runsAgainst / entryB.oversAgainst;
            entryB.netRunRate = Number((runRateFor - runRateAgainst).toFixed(3));
          }

          // Sort Points Table by points desc, then netRunRate desc
          tour.pointsTable.sort((a, b) => b.points - a.points || b.netRunRate - a.netRunRate);
          tour.completedMatches++;
          this.storage.saveTournaments(tournaments);
        }
      }
    }

    // 2. Update Team Stats
    const teams = this.storage.teams();
    const teamA = teams.find((t) => t.id === match.teamAId);
    const teamB = teams.find((t) => t.id === match.teamBId);

    if (teamA) {
      teamA.stats.matches++;
      if (match.result.winnerId === teamA.id) {
        teamA.stats.wins++;
      } else if (!match.result.isTie) {
        teamA.stats.losses++;
      } else {
        teamA.stats.ties++;
      }
      teamA.stats.winPercentage = Number(((teamA.stats.wins / teamA.stats.matches) * 100).toFixed(1));
    }

    if (teamB) {
      teamB.stats.matches++;
      if (match.result.winnerId === teamB.id) {
        teamB.stats.wins++;
      } else if (!match.result.isTie) {
        teamB.stats.losses++;
      } else {
        teamB.stats.ties++;
      }
      teamB.stats.winPercentage = Number(((teamB.stats.wins / teamB.stats.matches) * 100).toFixed(1));
    }
    this.storage.saveTeams(teams);
  }
}

