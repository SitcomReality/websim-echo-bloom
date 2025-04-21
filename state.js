// --- Initial State Definitions ---

export const INITIAL_PLAYER_PRESENCE = {
    burden: 0,
    inventory: {
        'Spirit Dew': 5, // Starting resources
        'Raw Essence': 5
    },
    incomingOathProposal: null, // { from: clientId, terms: "...", oathId: "..." }
    oathNotifications: {} // { oathId: { type: 'accepted'/'rejected'/'broken'/'fulfilled', partnerName: '...' } }
};

export const INITIAL_ROOM_STATE = {
    resources: { // Global resource pool (example)
        'Verdant Soil': 100,
        'Flowing Mana': 100
    },
    oaths: {}, // { oathId: { players: { p1: true, p2: true }, terms: "...", status: 'active'/'pending'/'broken'/'fulfilled', proposer: clientId } }
    harmony: 100 // Example global metric
};