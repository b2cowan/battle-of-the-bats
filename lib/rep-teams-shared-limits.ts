/** How many award types one club may share with its teams at a time (retired ones don't count). Drills' own limit is
 *  `MAX_SHARED_DRILLS_PER_ORG` (lib/rep-drills.ts). Pure, so the add route and the restore route hold one number. */
export const MAX_SHARED_AWARD_TYPES = 30;
