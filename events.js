import { v4 as uuidv4 } from 'uuid';
import { DOM_ELEMENTS, toggleOathProposalUI, clearOathProposalForm, enableProposeOathButton } from './ui.js';

export function setupEventHandlers(room, getCurrentOathProposal) {

    DOM_ELEMENTS.proposeOathBtn.onclick = () => {
        const isHidden = DOM_ELEMENTS.oathProposalUi.style.display === 'none';
        toggleOathProposalUI(isHidden);
        if (isHidden) {
            clearOathProposalForm();
        }
    };

    DOM_ELEMENTS.cancelOathProposalBtn.onclick = () => {
        toggleOathProposalUI(false);
    };

    DOM_ELEMENTS.sendOathProposalBtn.onclick = () => {
        const partnerId = DOM_ELEMENTS.oathPartnerSelect.value;
        const terms = DOM_ELEMENTS.oathTermsInput.value.trim();

        if (!partnerId) {
            alert("Please select a partner.");
            return;
        }
        if (!terms) {
            alert("Please enter the terms of the oath.");
            return;
        }

        const oathId = `oath-${uuidv4()}`;

        // 1. Update Room State to add the pending Oath
        room.updateRoomState({
            oaths: {
                [oathId]: {
                    players: {
                        [room.clientId]: true,
                        [partnerId]: true
                    },
                    terms: terms,
                    status: 'pending',
                    proposer: room.clientId // Track who proposed
                }
            }
        });

        // 2. Send a request to the partner
        room.requestPresenceUpdate(partnerId, {
            type: 'oath_proposal',
            from: room.clientId,
            terms: terms,
            oathId: oathId
        });

        // 3. Close the UI
        toggleOathProposalUI(false);
        alert('Oath proposal sent!');
    };

    DOM_ELEMENTS.acceptOathBtn.onclick = () => {
        const currentOathProposal = getCurrentOathProposal(); // Get current proposal from script.js state
        if (!currentOathProposal) return;

        const { from, oathId } = currentOathProposal;

        // 1. Update Room State: Change oath status to 'active'
        room.updateRoomState({
            oaths: {
                [oathId]: {
                    status: 'active'
                }
            }
        });

        // 2. Clear the incoming proposal from my presence
        room.updatePresence({
            incomingOathProposal: null
        });

        // 3. Notify the proposer
        const myUsername = room.peers[room.clientId]?.username || 'Someone';
        room.requestPresenceUpdate(from, {
            type: 'oath_response',
            oathId: oathId,
            response: 'accepted',
            responderName: myUsername
        });

        // 4. UI is hidden via presence update triggering updateMyStatusUI in script.js
         enableProposeOathButton(); // Re-enable propose button explicitly
    };

    DOM_ELEMENTS.rejectOathBtn.onclick = () => {
        const currentOathProposal = getCurrentOathProposal();
        if (!currentOathProposal) return;

        const { from, oathId } = currentOathProposal;

        // 1. Update Room State: Remove the pending oath
        room.updateRoomState({
            oaths: {
                [oathId]: null // Delete the pending oath
            }
        });

        // 2. Clear the incoming proposal from my presence
        room.updatePresence({
            incomingOathProposal: null
        });

        // 3. Notify the proposer
        const myUsername = room.peers[room.clientId]?.username || 'Someone';
        room.requestPresenceUpdate(from, {
            type: 'oath_response',
            oathId: oathId,
            response: 'rejected',
            responderName: myUsername
        });

        // 4. UI is hidden via presence update triggering updateMyStatusUI in script.js
        enableProposeOathButton(); // Re-enable propose button explicitly
    };

     // Add other event listeners here (e.g., resource conversion button)
     // DOM_ELEMENTS.convertResourceBtn.onclick = () => { ... };

}