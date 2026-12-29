import { ART_STUDIO_CHALLENGES, getArtStudioChallenge, validateArtStudioChallenges, hasCompleteChallengeChecklist } from './levels/challenges';
export { ART_STUDIO_CHALLENGES, getArtStudioChallenge, validateArtStudioChallenges, hasCompleteChallengeChecklist };
export type { ArtChallenge, ArtChallengeDifficulty } from './levels/challenges';

export class ArtChallenges {
  get availableChallenges() {
    return ART_STUDIO_CHALLENGES;
  }

  getChallenge(id: number) {
    return getArtStudioChallenge(id);
  }

  validate(): string[] {
    return validateArtStudioChallenges(this.availableChallenges);
  }
}
