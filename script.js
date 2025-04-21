import { v4 as uuidv4 } from 'uuid';

const room = new WebsimSocket();

// --- DOM Elements ---
const playerListElement = document.getElementById('player-list');
const myBurdenElement = document.getElementById('my-burden');
const myInventoryElement = document.getElementById('my-inventory');
const resourcePoolElement = document.getElementById('resource-pool');
const harmonyLevelElement = document.getElementById('harmony-level');
const oathListElement = document.getElementById('oath-list');
const proposeOathBtn = document.getElementById('propose-oath-btn');
const oathProposalUi = document.getElementById('oath-proposal-ui');
const oathPartnerSelect = document.getElementById('oath-partner');
const oathTermsInput = document.getElementById('oath-terms');
const sendOathProposalBtn = document.getElementById('send-oath-proposal-btn');
const cancelOathProposalBtn = document.getElementById('cancel-oath-proposal-btn');
const incomingOathUi = document.getElementById('incoming-oath-proposal-ui');
const oathProposerName = document.getElementById('oath-proposer-name');
const incomingOathTerms = document.getElementById('incoming-oath-terms');
const acceptOathBtn = document.getElementById('accept-oath-btn');
const rejectOathBtn = document.getElementById('reject-oath-btn');


// --- Game State ---
let currentOathProposal = null; // Holds details of an incoming proposal

// --- Initial State Definitions ---
const INITIAL_PLAYER_PRESENCE = {
    burden: 0,
    inventory: {
        'Spirit Dew': 5, // Starting resources
        'Raw Essence': 5
    },
    // activeConversion: null, // Example: { type: 'Dew -> Crystal', progress: 0, duration: 10 }
    incomingOathProposal: null, // { from: clientId, terms: "...", oathId: "..." }
    oathNotifications: {} // { oathId: { type: 'accepted'/'rejected'/'broken'/'fulfilled', partnerName: '...' } }
};

const INITIAL_ROOM_STATE = {
    resources: { // Global resource pool (example)
        'Verdant Soil': 100,
        'Flowing Mana': 100
    },
    oaths: {}, // { oathId: { players: { p1: true, p2: true }, terms: "...", status: 'active'/'pending'/'broken'/'fulfilled' } }
    harmony: 100 // Example global metric
};

// --- Rendering Functions ---

function renderPlayers(peers, presence) {
    playerListElement.innerHTML = ''; // Clear current list
    Object.keys(peers).forEach(clientId => {
        const peer = peers[clientId];
        const playerPresence = presence[clientId] || {}; // Handle case where presence might not be ready yet
        const burden = playerPresence.burden ?? 0; // Use nullish coalescing

        const li = document.createElement('li');
        li.innerHTML = `
      <div class="player-info">
          <img src="${peer.avatarUrl}" alt="${peer.username}'s avatar">
          <span>${peer.username} ${clientId === room.clientId ? '(You)' : ''}</span>
      </div>
      <span class="burden-value">Burden: ${burden}</span>
    `;
        playerListElement.appendChild(li);
    });

    // Update partner dropdown for oath proposals
    oathPartnerSelect.innerHTML = '';
    Object.keys(peers).forEach(clientId => {
        if (clientId !== room.clientId) {
             const option = document.createElement('option');
             option.value = clientId;
             option.textContent = peers[clientId].username;
             oathPartnerSelect.appendChild(option);
        }
    });
}

function renderMyStatus(myPresence) {
    if (!myPresence) return; // Own presence might not be available immediately

    myBurdenElement.textContent = myPresence.burden ?? 0;

    myInventoryElement.innerHTML = '<h3>My Inventory</h3>'; // Clear and add header
    if (myPresence.inventory) {
        Object.entries(myPresence.inventory).forEach(([resource, amount]) => {
            const div = document.createElement('div');
            div.className = 'inventory-item';
            div.textContent = `${resource}: ${amount}`;
            myInventoryElement.appendChild(div);
        });
    } else {
         myInventoryElement.innerHTML += '<p>Inventory is empty.</p>';
    }

    // Handle incoming oath proposal display
    if(myPresence.incomingOathProposal && myPresence.incomingOathProposal.oathId) {
        currentOathProposal = myPresence.incomingOathProposal;
        const proposer = room.peers[currentOathProposal.from];
        oathProposerName.textContent = proposer ? proposer.username : 'Unknown Player';
        incomingOathTerms.textContent = currentOathProposal.terms;
        incomingOathUi.style.display = 'block';
        oathProposalUi.style.display = 'none'; // Hide proposal creation if one is incoming
        proposeOathBtn.disabled = true;
    } else {
        currentOathProposal = null;
        incomingOathUi.style.display = 'none';
        proposeOathBtn.disabled = false; // Re-enable proposal button if no incoming proposal
    }

     // Handle oath notifications (simple alerts for now)
    if (myPresence.oathNotifications) {
        Object.keys(myPresence.oathNotifications).forEach(oathId => {
            const notification = myPresence.oathNotifications[oathId];
            if (notification) { // Check if notification exists
                 alert(`Oath Update from ${notification.partnerName}: Your oath proposal was ${notification.type}.`);
                 // Clear the notification after showing it
                 room.updatePresence({
                    oathNotifications: {
                        [oathId]: null // Remove the specific notification
                    }
                 });
            }

        });
    }

}

function renderRoomState(roomState) {
     if (!roomState) return;

    // Render Global Resources
    resourcePoolElement.innerHTML = '<h3>Available Resources</h3>'; // Clear and add header
    if (roomState.resources) {
        Object.entries(roomState.resources).forEach(([resource, amount]) => {
             const div = document.createElement('div');
             div.className = 'resource-item';
             div.textContent = `${resource}: ${amount}`;
             resourcePoolElement.appendChild(div);
        });
    } else {
         resourcePoolElement.innerHTML += '<p>No global resources.</p>';
    }


    // Render Harmony
    harmonyLevelElement.textContent = `${roomState.harmony ?? 100}%`;
    // Example: Change color based on harmony
    const harmony = roomState.harmony ?? 100;
    if (harmony > 75) harmonyLevelElement.style.color = '#2ecc71'; // Green
    else if (harmony > 40) harmonyLevelElement.style.color = '#f39c12'; // Orange
    else harmonyLevelElement.style.color = '#e74c3c'; // Red

    // Render Oaths
    oathListElement.innerHTML = ''; // Clear list
    if (roomState.oaths) {
        Object.entries(roomState.oaths).forEach(([oathId, oath]) => {
            // Only display active or pending oaths involving the current player
            if (oath && oath.players && oath.players[room.clientId] && (oath.status === 'active' || oath.status === 'pending')) {
                const li = document.createElement('li');
                const otherPlayerId = Object.keys(oath.players).find(id => id !== room.clientId);
                const otherPlayerName = room.peers[otherPlayerId] ? room.peers[otherPlayerId].username : 'Unknown Player';
                li.textContent = `Oath with ${otherPlayerName} (${oath.status}): ${oath.terms}`;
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
                oathListElement.appendChild(li);
            }
        });
         if(oathListElement.children.length === 0) {
            oathListElement.innerHTML = '<p>No active oaths involving you.</p>';
        }
    } else {
         oathListElement.innerHTML = '<p>No active oaths.</p>';
    }
}


// --- Event Handlers ---
proposeOathBtn.onclick = () => {
    if(oathProposalUi.style.display === 'none'){
        oathProposalUi.style.display = 'block';
        oathTermsInput.value = ''; // Clear previous terms
        proposeOathBtn.textContent = 'Cancel Proposal';
        incomingOathUi.style.display = 'none'; // Hide incoming if opening proposal
    } else {
         oathProposalUi.style.display = 'none';
         proposeOathBtn.textContent = 'Propose New Oath';
    }

};

cancelOathProposalBtn.onclick = () => {
    oathProposalUi.style.display = 'none';
    proposeOathBtn.textContent = 'Propose New Oath';
};

sendOathProposalBtn.onclick = () => {
    const partnerId = oathPartnerSelect.value;
    const terms = oathTermsInput.value.trim();

    if (!partnerId) {
        alert("Please select a partner.");
        return;
    }
    if (!terms) {
        alert("Please enter the terms of the oath.");
        return;
    }

    const oathId = `oath-${uuidv4()}`; // Generate unique ID for the oath

    // 1. Update Room State to add the pending Oath
    room.updateRoomState({
        oaths: {
            [oathId]: {
                players: {
                    [room.clientId]: true,
                    [partnerId]: true
                },
                terms: terms,
                status: 'pending', // Mark as pending until accepted
                proposer: room.clientId
            }
        }
    });

    // 2. Send a request to the partner to notify them of the proposal
    room.requestPresenceUpdate(partnerId, {
        type: 'oath_proposal',
        from: room.clientId,
        terms: terms,
        oathId: oathId
    });

    // 3. Close the UI
    oathProposalUi.style.display = 'none';
    proposeOathBtn.textContent = 'Propose New Oath';
    alert('Oath proposal sent!');
};

acceptOathBtn.onclick = () => {
     if (!currentOathProposal) return;

     const { from, oathId, terms } = currentOathProposal;

     // 1. Update Room State: Change oath status to 'active'
     room.updateRoomState({
         oaths: {
             [oathId]: { // Reference the existing oath by ID
                 status: 'active' // Update only the status
             }
         }
     });

     // 2. Clear the incoming proposal from my presence
     room.updatePresence({
         incomingOathProposal: null // Clear the proposal object
     });

     // 3. Notify the proposer that the oath was accepted
     const myUsername = room.peers[room.clientId]?.username || 'Someone';
     room.requestPresenceUpdate(from, {
         type: 'oath_response',
         oathId: oathId,
         response: 'accepted',
         responderName: myUsername
     });


     // 4. Hide the incoming UI
     incomingOathUi.style.display = 'none';
     currentOathProposal = null; // Clear local state
     proposeOathBtn.disabled = false; // Re-enable propose button
};

rejectOathBtn.onclick = () => {
    if (!currentOathProposal) return;

     const { from, oathId, terms } = currentOathProposal;

     // 1. Update Room State: Change oath status to 'rejected' (or remove it)
     // Option A: Remove the oath entirely
     room.updateRoomState({
         oaths: {
             [oathId]: null // Delete the pending oath
         }
     });
     // Option B: Mark as rejected (might be useful for history, but adds clutter)
     /*
     room.updateRoomState({
         oaths: {
             [oathId]: {
                 status: 'rejected'
             }
         }
     });
     */

     // 2. Clear the incoming proposal from my presence
     room.updatePresence({
         incomingOathProposal: null
     });

      // 3. Notify the proposer that the oath was rejected
     const myUsername = room.peers[room.clientId]?.username || 'Someone';
     room.requestPresenceUpdate(from, {
         type: 'oath_response',
         oathId: oathId,
         response: 'rejected',
         responderName: myUsername
     });

     // 4. Hide the incoming UI
     incomingOathUi.style.display = 'none';
     currentOathProposal = null; // Clear local state
     proposeOathBtn.disabled = false; // Re-enable propose button
};


// --- Websim Initialization and Subscriptions ---

async function initializeGame() {
  await room.initialize();

  console.log("Connected!", room.clientId);
  console.log("Initial Presence:", room.presence);
  console.log("Initial Room State:", room.roomState);
  console.log("Initial Peers:", room.peers);

  // Set initial presence and room state if they are empty
  // Note: This might cause race conditions if multiple players join simultaneously.
  // A more robust approach might involve a designated "host" or server-side logic.
  const myClientId = room.clientId;
  if (!room.presence[myClientId]) {
      console.log("Setting initial presence for client:", myClientId);
      room.updatePresence(INITIAL_PLAYER_PRESENCE);
  }

  // Only initialize room state if it seems empty (less likely to overwrite)
  if (Object.keys(room.roomState).length === 0) {
      console.log("Setting initial room state");
       room.updateRoomState(INITIAL_ROOM_STATE);
  } else if (!room.roomState.oaths) {
       // If room state exists but oaths part is missing, add it
       console.log("Initializing oaths in room state");
       room.updateRoomState({ oaths: INITIAL_ROOM_STATE.oaths });
  } else if (!room.roomState.resources) {
      console.log("Initializing resources in room state");
      room.updateRoomState({ resources: INITIAL_ROOM_STATE.resources });
  } else if (room.roomState.harmony === undefined) {
       console.log("Initializing harmony in room state");
       room.updateRoomState({ harmony: INITIAL_ROOM_STATE.harmony });
  }


  // Initial render
  renderPlayers(room.peers, room.presence);
  renderMyStatus(room.presence[myClientId]);
  renderRoomState(room.roomState);

  // Subscribe to changes
  room.subscribePresence((currentPresence) => {
    console.log("Presence updated:", currentPresence);
    renderPlayers(room.peers, currentPresence); // Need peers to render player list correctly
    renderMyStatus(currentPresence[myClientId]); // Update own status display
     // Potentially update other UI elements reacting to presence changes
  });

  room.subscribeRoomState((currentRoomState) => {
    console.log("Room state updated:", currentRoomState);
    renderRoomState(currentRoomState);
     // Potentially update other UI elements reacting to room state changes
  });

  // Handle requests from other players (like oath proposals)
  room.subscribePresenceUpdateRequests((updateRequest, fromClientId) => {
      console.log("Received presence update request:", updateRequest, "from", fromClientId);
      const myPresence = room.presence[room.clientId];

      switch (updateRequest.type) {
           case 'oath_proposal':
                // Update my presence to show the incoming proposal UI
                room.updatePresence({
                    incomingOathProposal: {
                        from: fromClientId,
                        terms: updateRequest.terms,
                        oathId: updateRequest.oathId
                    }
                });
                break;
            case 'oath_response':
                // The proposer receives this notification
                 const responderName = updateRequest.responderName || 'Someone';
                 // Add a notification to presence
                 room.updatePresence({
                     oathNotifications: {
                         // Use existing notifications, add the new one
                         // Note: Using the oathId as key overwrites previous notifications for the same oath easily
                         [updateRequest.oathId]: {
                            type: updateRequest.response, // 'accepted' or 'rejected'
                            partnerName: responderName
                         }
                     }
                 });

                 // Optionally, update burden or harmony based on response (e.g., penalty for rejection?)
                 // if (updateRequest.response === 'rejected') {
                 //     // Example: small burden increase for proposer if rejected
                 //     room.updatePresence({ burden: (myPresence.burden || 0) + 1 });
                 // }
                 break;

           // --- TODO: Handle other request types ---
           // case 'resource_transfer_request':
           // case 'damage': // If combat is added
           // case 'burden_increase': // e.g., if player A breaks an oath affecting player B

           default:
                console.warn("Unhandled presence update request type:", updateRequest.type);
      }
  });

  // Handle broadcast events (optional for now)
  room.onmessage = (event) => {
    const data = event.data;
    console.log("Received message:", data);
    switch (data.type) {
      case "connected":
        console.log(`Player connected: ${data.username} (${data.clientId})`);
        // Presence subscription already handles adding the player to the list
        break;
      case "disconnected":
        console.log(`Player disconnected: ${data.username} (${data.clientId})`);
        // Presence subscription already handles removing the player
        break;
      // --- TODO: Handle custom broadcast events ---
      // case 'resource_converted_effect': // e.g., play a sound or visual effect
      // case 'oath_broken_effect':
      default:
        console.log("Received unhandled event type:", data.type);
    }
  };
}

// --- Start the game ---
initializeGame().catch(error => {
  console.error("Failed to initialize game:", error);
  // Display error to user potentially
});

