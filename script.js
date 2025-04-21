import { v4 as uuidv4 } from 'uuid';
import { INITIAL_PLAYER_PRESENCE, INITIAL_ROOM_STATE } from './state.js';
import {
    DOM_ELEMENTS,
    renderPlayers,
    renderMyStatus,
    renderRoomState,
    toggleOathProposalUI,
    updateOathPartnerOptions,
    showIncomingOathUI,
    hideIncomingOathUI,
    clearOathProposalForm,
    enableProposeOathButton,
    disableProposeOathButton,
} from './ui.js';
import { setupEventHandlers } from './events.js';
import { handlePresenceUpdateRequests, handleRoomMessages } from './websimHandlers.js';

const room = new WebsimSocket();

// Global state accessible by modules if needed (or pass explicitly)
let currentOathProposal = null; // Holds details of an incoming proposal for event handlers


// --- Helper function specific to script.js ---
function updateMyStatusUI(myPresence) {
    renderMyStatus(myPresence, room.peers); // Pass peers for potential use in renderMyStatus

    // Handle incoming oath proposal display
    if(myPresence?.incomingOathProposal && myPresence.incomingOathProposal.oathId) {
        currentOathProposal = myPresence.incomingOathProposal; // Update global state for event handlers
        showIncomingOathUI(currentOathProposal, room.peers);
        disableProposeOathButton();
    } else {
        currentOathProposal = null; // Clear global state
        hideIncomingOathUI();
        // Re-enable proposal button only if the proposal UI is not open
        if (DOM_ELEMENTS.oathProposalUi.style.display === 'none') {
            enableProposeOathButton();
        }
    }

    // Handle oath notifications (simple alerts for now)
    if (myPresence?.oathNotifications) {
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

// --- Websim Initialization and Subscriptions ---

async function initializeGame() {
    await room.initialize();

    console.log("Connected!", room.clientId);
    console.log("Initial Presence:", room.presence);
    console.log("Initial Room State:", room.roomState);
    console.log("Initial Peers:", room.peers);

    // --- Initialize UI and Event Handlers ---
    setupEventHandlers(room, () => currentOathProposal); // Pass room and getter for current proposal


    // --- Set Initial State ---
    const myClientId = room.clientId;
    if (!room.presence[myClientId]) {
        console.log("Setting initial presence for client:", myClientId);
        room.updatePresence(INITIAL_PLAYER_PRESENCE);
    }

    if (Object.keys(room.roomState).length === 0) {
        console.log("Setting initial room state");
        room.updateRoomState(INITIAL_ROOM_STATE);
    } else {
        // Ensure sub-objects exist if room state is partially initialized
        let roomStateUpdate = {};
        if (!room.roomState.oaths) {
            console.log("Initializing oaths in room state");
            roomStateUpdate.oaths = INITIAL_ROOM_STATE.oaths;
        }
        if (!room.roomState.resources) {
            console.log("Initializing resources in room state");
            roomStateUpdate.resources = INITIAL_ROOM_STATE.resources;
        }
        if (room.roomState.harmony === undefined) {
            console.log("Initializing harmony in room state");
            roomStateUpdate.harmony = INITIAL_ROOM_STATE.harmony;
        }
        if (Object.keys(roomStateUpdate).length > 0) {
            room.updateRoomState(roomStateUpdate);
        }
    }


    // --- Initial Render ---
    renderPlayers(room.peers, room.presence, room.clientId);
    updateOathPartnerOptions(room.peers, room.clientId);
    updateMyStatusUI(room.presence[myClientId]);
    renderRoomState(room.roomState, room.peers, room.clientId);

    // --- Subscribe to Changes ---
    room.subscribePresence((currentPresence) => {
        console.log("Presence updated:", currentPresence);
        renderPlayers(room.peers, currentPresence, room.clientId);
        updateOathPartnerOptions(room.peers, room.clientId); // Update dropdown if peers change
        updateMyStatusUI(currentPresence[myClientId]); // Use helper to handle complex UI updates
        renderRoomState(room.roomState, room.peers, room.clientId); // Re-render oaths in case status changes visible here
    });

    room.subscribeRoomState((currentRoomState) => {
        console.log("Room state updated:", currentRoomState);
        renderRoomState(currentRoomState, room.peers, room.clientId);
        // Potentially update other UI elements reacting to room state changes
    });

    // Handle requests from other players
    room.subscribePresenceUpdateRequests((updateRequest, fromClientId) => {
        handlePresenceUpdateRequests(updateRequest, fromClientId, room);
    });

    // Handle broadcast events
    room.onmessage = (event) => {
        handleRoomMessages(event, room);
    };
}

// --- Start the game ---
initializeGame().catch(error => {
    console.error("Failed to initialize game:", error);
    // Display error to user potentially
});