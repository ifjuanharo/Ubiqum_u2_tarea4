import { getTopBottomLoyalty } from './statistics.js';

/**
 * Prepare the loyalty lists for the selected chamber.
 * The returned object contains both the minimum 10% (including ties)
 * and the complete sorted list.
 */
export function getLoyaltyLists(members) {
    return getTopBottomLoyalty(members);
}
