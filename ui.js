// --- DOM Elements ---
export const DOM_ELEMENTS = {
    playerListElement: document.getElementById('player-list'),
    myBurdenElement: document.getElementById('my-burden'),
    myInventoryElement: document.getElementById('my-inventory'),
    resourcePoolElement: document.getElementById('resource-pool'),
    harmonyLevelElement: document.getElementById('harmony-level'),
    oathListElement: document.getElementById('oath-list'),
    proposeOathBtn: document.getElementById('propose-oath-btn'),
    oathProposalUi: document.getElementById('oath-proposal-ui'),
    oathPartnerSelect: document.getElementById('oath-partner'),
    oathTermsInput: document.getElementById('oath-terms'),
    sendOathProposalBtn: document.getElementById('send-oath-proposal-btn'),
    cancelOathProposalBtn: document.getElementById('cancel-oath-proposal-btn'),
    incomingOathUi: document.getElementById('incoming-oath-proposal-ui'),
    oathProposerName: document.getElementById('oath-proposer-name'),
    incomingOathTerms: document.getElementById('incoming-oath-terms'),
    acceptOathBtn: document.getElementById('accept-oath-btn'),
    rejectOathBtn: document.getElementById('reject-oath-btn'),
    // Add other elements as needed
};


// --- Rendering Functions ---

export function renderPlayers(peers, presence, myClientId) {
    DOM_ELEMENTS.playerListElement.innerHTML = ''; // Clear current list
    if (!peers) return;

    Object.keys(peers).forEach(clientId => {
        const peer = peers[clientId];
        const playerPresence = presence[clientId] || {};
        const burden = playerPresence.burden ?? 0;

        const li = document.createElement('li');
        li.innerHTML = `
      <div class="player-info">
          <img src="${peer.avatarUrl}" alt="${peer.username}'s avatar">
          <span>${peer.username} ${clientId === myClientId ? '(You)' : ''}</span>
      </div>
      <span class="burden-value">Burden: ${burden}</span>
    `;
        DOM_ELEMENTS.playerListElement.appendChild(li);
    });
}

export function updateOathPartnerOptions(peers, myClientId) {
     // Update partner dropdown for oath proposals
    const currentSelection = DOM_ELEMENTS.oathPartnerSelect.value;
    DOM_ELEMENTS.oathPartnerSelect.innerHTML = '';
     if (!peers) return;

    Object.keys(peers).forEach(clientId => {
        if (clientId !== myClientId) {
             const option = document.createElement('option');
             option.value = clientId;
             option.textContent = peers[clientId].username;
             if (clientId === currentSelection) {
                 option.selected = true; // Preserve selection if possible
             }
             DOM_ELEMENTS.oathPartnerSelect.appendChild(option);
        }
    });
}

export function renderMyStatus(myPresence, peers) {
    if (!myPresence) {
        // Handle case where own presence isn't available yet
        DOM_ELEMENTS.myBurdenElement.textContent = 'N/A';
        DOM_ELEMENTS.myInventoryElement.innerHTML = '<h3>My Inventory</h3><p>Loading...</p>';
        return;
    }

    DOM_ELEMENTS.myBurdenElement.textContent = myPresence.burden ?? 0;

    DOM_ELEMENTS.myInventoryElement.innerHTML = '<h3>My Inventory</h3>'; // Clear and add header
    if (myPresence.inventory && Object.keys(myPresence.inventory).length > 0) {
        Object.entries(myPresence.inventory).forEach(([resource, amount]) => {
            const div = document.createElement('div');
            div.className = 'inventory-item';
            div.textContent = `${resource}: ${amount}`;
            DOM_ELEMENTS.myInventoryElement.appendChild(div);
        });
    } else {
         DOM_ELEMENTS.myInventoryElement.innerHTML += '<p>Inventory is empty.</p>';
    }

    // NOTE: Incoming oath UI and notifications are handled in script.js's updateMyStatusUI
    // to keep the logic coupled with state changes and alerts centralized there.
    // This function focuses only on rendering burden and inventory.
}

export function renderRoomState(roomState, peers, myClientId) {
     if (!roomState || !peers) return;

    // Render Global Resources
    DOM_ELEMENTS.resourcePoolElement.innerHTML = '<h3>Available Resources</h3>'; // Clear and add header
    if (roomState.resources && Object.keys(roomState.resources).length > 0) {
        Object.entries(roomState.resources).forEach(([resource, amount]) => {
             const div = document.createElement('div');
             div.className = 'resource-item';
             div.textContent = `${resource}: ${amount}`;
             DOM_ELEMENTS.resourcePoolElement.appendChild(div);
        });
    } else {
         DOM_ELEMENTS.resourcePoolElement.innerHTML += '<p>No global resources.</p>';
    }

    // Render Harmony
    const harmony = roomState.harmony ?? 100;
    DOM_ELEMENTS.harmonyLevelElement.textContent = `${harmony}%`;
    if (harmony > 75) DOM_ELEMENTS.harmonyLevelElement.style.color = '#2ecc71'; // Green
    else if (harmony > 40) DOM_ELEMENTS.harmonyLevelElement.style.color = '#f39c12'; // Orange
    else DOM_ELEMENTS.harmonyLevelElement.style.color = '#e74c3c'; // Red

    // Render Oaths
    DOM_ELEMENTS.oathListElement.innerHTML = ''; // Clear list
    let hasVisibleOaths = false;
    if (roomState.oaths) {
        Object.entries(roomState.oaths).forEach(([oathId, oath]) => {
            // Only display active or pending oaths involving the current player
            if (oath && oath.players && oath.players[myClientId] && (oath.status === 'active' || oath.status === 'pending')) {
                hasVisibleOaths = true;
                const li = document.createElement('li');
                const otherPlayerId = Object.keys(oath.players).find(id => id !== myClientId);
                const otherPlayerName = peers[otherPlayerId] ? peers[otherPlayerId].username : 'Unknown Player';
                const statusText = oath.status === 'pending' ? `Pending (from ${oath.proposer === myClientId ? 'you' : otherPlayerName})` : 'Active';
                li.textContent = `Oath with ${otherPlayerName} (${statusText}): ${oath.terms}`;
                 // Add buttons for active oaths (e.g., fulfill, break - future implementation)
                 if(oath.status === 'active') {
                    // Example buttons:
                    // const fulfillBtn = document.createElement('button');
                    // fulfillBtn.textContent = 'Fulfill';
                    // const breakBtn = document.createElement('button');
                    // breakBtn.textContent = 'Break';
                    // li.appendChild(fulfillBtn);
                    // li.appendChild(breakBtn);
                 }
                DOM_ELEMENTS.oathListElement.appendChild(li);
            }
        });
    }

    if(!hasVisibleOaths) {
        DOM_ELEMENTS.oathListElement.innerHTML = '<p>No active or pending oaths involving you.</p>';
    }
}

// --- UI State Functions ---

export function toggleOathProposalUI(show) {
    if (show) {
        DOM_ELEMENTS.oathProposalUi.style.display = 'block';
        DOM_ELEMENTS.proposeOathBtn.textContent = 'Cancel Proposal';
        hideIncomingOathUI(); // Ensure incoming is hidden when opening proposal
    } else {
        DOM_ELEMENTS.oathProposalUi.style.display = 'none';
        DOM_ELEMENTS.proposeOathBtn.textContent = 'Propose New Oath';
    }
}

export function clearOathProposalForm() {
     DOM_ELEMENTS.oathTermsInput.value = '';
     // Optionally reset partner selection:
     // DOM_ELEMENTS.oathPartnerSelect.selectedIndex = 0;
}


export function showIncomingOathUI(proposal, peers) {
    if (!proposal || !peers) return;
    const proposer = peers[proposal.from];
    DOM_ELEMENTS.oathProposerName.textContent = proposer ? proposer.username : 'Unknown Player';
    DOM_ELEMENTS.incomingOathTerms.textContent = proposal.terms;
    DOM_ELEMENTS.incomingOathUi.style.display = 'block';
    toggleOathProposalUI(false); // Hide proposal creation if one is incoming
}

export function hideIncomingOathUI() {
    DOM_ELEMENTS.incomingOathUi.style.display = 'none';
}

export function enableProposeOathButton() {
    DOM_ELEMENTS.proposeOathBtn.disabled = false;
}

export function disableProposeOathButton() {
    DOM_ELEMENTS.proposeOathBtn.disabled = true;
}