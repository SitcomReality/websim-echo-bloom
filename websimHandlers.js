export function handlePresenceUpdateRequests(updateRequest, fromClientId, room) {
    console.log("Received presence update request:", updateRequest, "from", fromClientId);
    const myPresence = room.presence[room.clientId];

    switch (updateRequest.type) {
        case 'oath_proposal':
            // Update my presence to show the incoming proposal UI
            // This will trigger the UI update via the subscribePresence listener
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
            // Add a notification to presence state
            // This will trigger the alert via the subscribePresence listener
            room.updatePresence({
                oathNotifications: {
                    // Note: Using object spread syntax like this requires care if multiple
                    // async updates happen. Directly setting the key is safer here.
                    ...myPresence.oathNotifications, // Keep existing notifications
                    [updateRequest.oathId]: {
                        type: updateRequest.response, // 'accepted' or 'rejected'
                        partnerName: responderName
                    }
                }
            });

            // Optionally, update burden or harmony based on response
            // if (updateRequest.response === 'rejected') {
            //     // Example: small burden increase for proposer if rejected
            //     room.updatePresence({ burden: (myPresence.burden || 0) + 1 });
            // }
            break;

        // --- TODO: Handle other request types ---
        // case 'resource_transfer_request':
        // case 'damage':
        // case 'burden_increase':

        default:
            console.warn("Unhandled presence update request type:", updateRequest.type);
    }
}


export function handleRoomMessages(event, room) {
     const data = event.data;
    console.log("Received message:", data);
    switch (data.type) {
      case "connected":
        console.log(`Player connected: ${data.username} (${data.clientId})`);
        // Presence subscription already handles UI updates for player list
        break;
      case "disconnected":
        console.log(`Player disconnected: ${data.username} (${data.clientId})`);
        // Presence subscription already handles UI updates for player list
        break;
      // --- TODO: Handle custom broadcast events ---
      // case 'resource_converted_effect': // e.g., play a sound or visual effect
      // case 'oath_broken_effect':
      default:
        console.log("Received unhandled event type:", data.type);
    }
}