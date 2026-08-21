export const parties = {
    D: 'Democrat',
    R: 'Republican',
    ID: 'Independent',
    I: 'Independent'
};

export const states = {
    AL: 'Alabama', AK: 'Alaska', AS: 'American Samoa', AZ: 'Arizona', AR: 'Arkansas',
    CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District Of Columbia',
    FM: 'Federated States Of Micronesia', FL: 'Florida', GA: 'Georgia', GU: 'Guam', HI: 'Hawaii',
    ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
    ME: 'Maine', MH: 'Marshall Islands', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
    MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
    NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
    MP: 'Northern Mariana Islands', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PW: 'Palau', PA: 'Pennsylvania',
    PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee',
    TX: 'Texas', UT: 'Utah', VT: 'Vermont', VI: 'Virgin Islands', VA: 'Virginia', WA: 'Washington',
    WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
};

export function fetchJson(url) {
    return fetch(url).then(response => {
        if (!response.ok) throw new Error(`Could not load ${url}`);
        return response.json();
    }).then(data => {
        data.statistics = {};
        return data;
    });
}

export function makeStatesMenu() {
    return `
        <option value="">Select a State</option>
        ${Object.entries(states).map(([abbreviation, name]) => `
            <option value="${abbreviation}">${name}</option>
        `).join('')}
    `;
}

function memberName(member) {
    return [member.first_name, member.middle_name, member.last_name, member.suffix]
        .filter(Boolean)
        .join(' ');
}

function yearsInOffice(member, chamber) {
    if (chamber === 'senate') {
        return member.seniority ?? 'N/A';
    }

    if (!member.begin_date) return 'N/A';

    const start = new Date(member.begin_date);
    const end = member.end_date ? new Date(member.end_date) : new Date();
    const years = Math.max(0, (end - start) / (1000 * 60 * 60 * 24 * 365.25));
    return years.toFixed(1);
}

function partyName(code) {
    return parties[code] || code || 'N/A';
}

function memberUrl(member) {
    // House data may not contain a URL. In that case, do not create a broken link.
    return member.url || null;
}

export function makeMemberRows(data, selectedParties, selectedState, chamber = 'senate') {
    const members = data?.results?.[0]?.members || [];

    const filteredMembers = members.filter(member => {
        const partyMatches = (selectedParties.length === 0 || selectedParties.includes(member.party));
        const stateMatches = selectedState === '' || member.state === selectedState;
        return partyMatches && stateMatches;
    });

    return filteredMembers.map(member => {
        const url = memberUrl(member);
        const name = memberName(member);
        const displayName = url
            ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`
            : name;

        const party = partyName(member.party);
        // The House table shows only the state, not the congressional district.
        const district = '';

        const years = yearsInOffice(member, chamber);
        const votesWithParty = member.votes_with_party_pct ?? 'N/A';

        return `
            <tr>
                <td>${displayName}</td>
                <td>${party}</td>
                <td>${member.state || 'N/A'}${district}</td>
                <td>${years}</td>
                <td>${votesWithParty === 'N/A' ? 'N/A' : `${votesWithParty}%`}</td>
            </tr>
        `;
    }).join('');
}

export function getChamber() {
    const params = new URLSearchParams(window.location.search);
    return params.get('chamber') === 'house' ? 'house' : 'senate';
}

export function setActiveNavigation() {
    const currentUrl = new URL(window.location.href);
    const currentPage = currentUrl.pathname.split('/').pop() || 'index.html';
    const currentChamber = currentUrl.searchParams.get('chamber') === 'house' ? 'house' : 'senate';

    const links = document.querySelectorAll('.navbar a[href]');

    links.forEach(link => {
        link.classList.remove('active');
        link.removeAttribute('aria-current');

        const linkUrl = new URL(link.getAttribute('href'), window.location.href);
        const linkPage = linkUrl.pathname.split('/').pop() || 'index.html';
        const linkChamber = linkUrl.searchParams.get('chamber');
        const isDropdownHeading = link.classList.contains('dropdown-toggle');

        let isCurrent = false;

        if (currentPage === 'index.html' && linkPage === 'index.html') {
            isCurrent = true;
        } else if (['members.html', 'attendance.html', 'loyalty.html'].includes(currentPage)) {
            const sectionMatches = linkPage === currentPage;

            if (sectionMatches && isDropdownHeading) {
                isCurrent = true;
            } else if (sectionMatches && linkChamber) {
                isCurrent = linkChamber === currentChamber;
            }
        }

        link.classList.toggle('active', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'page');
    });
}

function formatPercentage(value) {
    return Number.isFinite(Number(value)) ? `${Number(value).toFixed(2)}%` : 'N/A';
}

function displayParty(code) {
    return partyName(code);
}

export function makeCountRows(statistics) {
    const counts = statistics?.counts || {};
    const missed = statistics?.missed || {};
    const votedWithParty = statistics?.votedWithParty || {};

    const partiesToShow = [
        ['R', 'Republican'],
        ['D', 'Democrat'],
        ['ID', 'Independent']
    ];

    const rows = partiesToShow.map(([code, name]) => `
        <tr>
            <td>${name}</td>
            <td>${Number.isFinite(Number(counts[code])) ? counts[code] : 0}</td>
            <td>${formatPercentage(votedWithParty[code])}</td>
            <td>${formatPercentage(missed[code])}</td>
        </tr>
    `).join('');

    const total = partiesToShow.reduce((sum, [code]) => sum + (Number(counts[code]) || 0), 0);

    return `${rows}
        <tr class="table-secondary fw-bold">
            <td>Total</td>
            <td>${total}</td>
            <td></td>
            <td></td>
        </tr>`;
}

export function makeMemberStatRows(members, includeParty = true) {
    return members.map(member => {
        const missedVotes = Number(member.missedVotes);
        const missedVotesDisplay = Number.isFinite(missedVotes) ? missedVotes : 'N/A';
        const missedPct = Number(member.missedVotesPct);
        const missedPctDisplay = Number.isFinite(missedPct) ? `${missedPct.toFixed(2)}%` : 'N/A';

        return `
            <tr>
                <td>${member.name || 'N/A'}</td>
                ${includeParty ? `<td>${displayParty(member.party)}</td>` : ''}
                <td>${missedVotesDisplay}</td>
                <td>${missedPctDisplay}</td>
            </tr>
        `;
    }).join('');
}

export function makeLoyaltyRows(members) {
    return members.map(member => {
        const partyVotes = Number(member.partyVotes);
        const partyVotesDisplay = Number.isFinite(partyVotes) ? partyVotes : 'N/A';

        return `
            <tr>
                <td>${member.name || 'N/A'}</td>
                <td>${displayParty(member.party)}</td>
                <td>${partyVotesDisplay}</td>
                <td>${formatPercentage(member.partyVotesPct)}</td>
            </tr>
        `;
    }).join('');
}
