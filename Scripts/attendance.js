import { getTopBottomAttendance } from './statistics.js';

export function getAttendanceLists(members) {
    return getTopBottomAttendance(members);
}
