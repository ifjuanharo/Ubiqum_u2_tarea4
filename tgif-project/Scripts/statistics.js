function getMembers(chamberData) {
    return chamberData?.results?.[0]?.members || [];
}

function normalizeMissedVotesPct(member) {
    if (Number.isFinite(Number(member.missed_votes_pct))) {
        return Number(member.missed_votes_pct);
    }

    const missedVotes = Number(member.missed_votes);
    const totalVotes = Number(member.total_votes);

    if (Number.isFinite(missedVotes) && Number.isFinite(totalVotes) && totalVotes > 0) {
        return (missedVotes / totalVotes) * 100;
    }

    return null;
}

function average(values) {
    const validValues = values.filter(value => Number.isFinite(value));
    if (validValues.length === 0) return null;
    return validValues.reduce((sum, value) => sum + value, 0) / validValues.length;
}

export function calculateCounts(members) {
    const counts = { D: 0, R: 0, ID: 0 };

    members.forEach(member => {
        if (Object.prototype.hasOwnProperty.call(counts, member.party)) {
            counts[member.party] += 1;
        }
    });

    return counts;
}

export function calculateMissedVotes(members) {
    const valuesByParty = { D: [], R: [], ID: [] };

    members.forEach(member => {
        if (!Object.prototype.hasOwnProperty.call(valuesByParty, member.party)) return;
        const missedPct = normalizeMissedVotesPct(member);
        if (missedPct !== null) valuesByParty[member.party].push(missedPct);
    });

    return {
        D: average(valuesByParty.D),
        R: average(valuesByParty.R),
        ID: average(valuesByParty.ID)
    };
}

export function calculateVotedWithParty(members) {
    const valuesByParty = { D: [], R: [], ID: [] };

    members.forEach(member => {
        if (!Object.prototype.hasOwnProperty.call(valuesByParty, member.party)) return;
        const value = Number(member.votes_with_party_pct);
        if (Number.isFinite(value)) valuesByParty[member.party].push(value);
    });

    return {
        D: average(valuesByParty.D),
        R: average(valuesByParty.R),
        ID: average(valuesByParty.ID)
    };
}

export function calculateStatistics(data) {
    ['senate', 'house'].forEach(chamber => {
        const members = getMembers(data[chamber]);

        if (!data[chamber].statistics) {
            data[chamber].statistics = {};
        }

        data[chamber].statistics.counts = calculateCounts(members);
        data[chamber].statistics.missed = calculateMissedVotes(members);
        data[chamber].statistics.votedWithParty = calculateVotedWithParty(members);
    });

    return data;
}

export function getMemberAttendanceData(members) {
    return members.map(member => ({
        name: [member.first_name, member.middle_name, member.last_name, member.suffix]
            .filter(Boolean)
            .join(' '),
        party: member.party,
        missedVotes: Number.isFinite(Number(member.missed_votes)) ? Number(member.missed_votes) : null,
        missedVotesPct: normalizeMissedVotesPct(member)
    })).filter(member => member.missedVotes !== null && member.missedVotesPct !== null);
}

export function getMemberLoyaltyData(members) {
    return members.map(member => ({
        name: [member.first_name, member.middle_name, member.last_name, member.suffix]
            .filter(Boolean)
            .join(' '),
        party: member.party,
        partyVotes: Number.isFinite(Number(member.total_votes)) && Number.isFinite(Number(member.votes_with_party_pct))
            ? Math.round(Number(member.total_votes) * Number(member.votes_with_party_pct) / 100)
            : null,
        partyVotesPct: Number.isFinite(Number(member.votes_with_party_pct))
            ? Number(member.votes_with_party_pct)
            : null
    })).filter(member => member.partyVotes !== null && member.partyVotesPct !== null);
}

export function getTopBottomByMetric(items, valueKey, ascending = true) {
    const sorted = [...items].sort((a, b) => {
        const difference = ascending
            ? a[valueKey] - b[valueKey]
            : b[valueKey] - a[valueKey];
        return difference || a.name.localeCompare(b.name);
    });

    if (sorted.length === 0) return { initial: [], full: [] };

    const minimumCount = Math.max(1, Math.ceil(sorted.length * 0.10));
    const cutoffValue = sorted[minimumCount - 1][valueKey];
    const initial = sorted.slice(0, minimumCount);
    // `initial` is the minimum 10%, extended to include ties at the cutoff.
    // `full` must contain the complete sorted list so the Full Attendance/Full Loyal
    // options really show every member.
    const extended = sorted.filter(item => ascending
        ? item[valueKey] <= cutoffValue
        : item[valueKey] >= cutoffValue
    );

    return { initial: extended, full: sorted };
}

export function getTopBottomAttendance(members) {
    const items = getMemberAttendanceData(members);
    return {
        leastEngaged: getTopBottomByMetric(items, 'missedVotes', false),
        mostEngaged: getTopBottomByMetric(items, 'missedVotes', true)
    };
}

export function getTopBottomLoyalty(members) {
    const items = getMemberLoyaltyData(members);
    return {
        leastLoyal: getTopBottomByMetric(items, 'partyVotesPct', true),
        mostLoyal: getTopBottomByMetric(items, 'partyVotesPct', false)
    };
}
