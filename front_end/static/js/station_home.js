// Global variable to keep track of our refresh timer
let autoRefreshTimer = null;

async function loadPage() {
    // 1. Clear any existing timer to prevent overlapping refresh loops
    if (autoRefreshTimer) {
        clearTimeout(autoRefreshTimer);
        autoRefreshTimer = null;
    }

    const userRole = document.getElementById("hidden-role").value;
    const tbodyEl_pending_tickets = document.getElementById("pending-tickets_table-body");
    const tbodyEl_in_progress_tickets = document.getElementById("in-progress-tickets_table-body");
    const tbodyEl_completed_tickets = document.getElementById("completed-tickets-table-body");

    let pendingCount = 0; 

    // 2. Load Pending Tickets using the unified API function
    try {
        const pendingTickets = await getAllTicketsByDestinationAndStatus(userRole, "pending");
        pendingCount = pendingTickets ? pendingTickets.length : 0;
        renderPendingTickets(pendingTickets, tbodyEl_pending_tickets);
    } catch (error) {
        tbodyEl_pending_tickets.innerHTML = `<tr><td colspan="6" style="color:red; text-align:center;">Error loading pending tickets: ${error.message}</td></tr>`;
    }

    // 3. Load In Progress Tickets using the unified API function
    try {
        const inProgressTickets = await getAllTicketsByDestinationAndStatus(userRole, "in_progress");
        renderInProgressTickets(inProgressTickets, tbodyEl_in_progress_tickets);
    } catch (error) {
        tbodyEl_in_progress_tickets.innerHTML = `<tr><td colspan="6" style="color:red; text-align:center;">Error loading in progress tickets: ${error.message}</td></tr>`;
    }

    // 4. Load Completed Tickets using the unified API function
    try {
        const completedTickets = await getAllTicketsByDestinationAndStatus(userRole, "completed");
        renderCompletedTickets(completedTickets, tbodyEl_completed_tickets);
    } catch (error) {
        tbodyEl_completed_tickets.innerHTML = `<tr><td colspan="6" style="color:red; text-align:center;">Error loading completed tickets: ${error.message}</td></tr>`;
    }

    // Smart Auto-Refresh: Only if there are no pending tickets requiring immediate attention
    if (pendingCount === 0) {
        autoRefreshTimer = setTimeout(loadPage, 10000); 
    }
}

// --- PENDING TICKETS ---
function renderPendingTickets(tickets, tbodyEl) {
    tbodyEl.innerHTML = ""; 

    if (!tickets || tickets.length === 0) {
        tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: gray;"><em>No pending tickets! Good job :)</em></td></tr>`;
        return;
    }

    tickets.sort((a, b) => {
        const timeA = a.time_at_creation ? new Date(a.time_at_creation).getTime() : 0;
        const timeB = b.time_at_creation ? new Date(b.time_at_creation).getTime() : 0;
        return timeA - timeB; 
    });

    tickets.forEach(ticket => {
        const row = document.createElement("tr");

        let timeString = "Unknown";
        if (ticket.time_at_creation) {
            timeString = new Date(ticket.time_at_creation).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        }

        const editorName = ticket.last_editor || "Unknown";

        row.innerHTML = `
            <td>${timeString}</td>
            <td>${ticket.ticket_id}</td>
            <td>${editorName}</td>
            <td>
                <button onclick="window.location.href='ticket_view?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;">View</button>
            </td>
            <td>
                <button onclick="window.location.href='/ticket_edit?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;">Edit</button>
            </td>
            <td>
                <button onclick="startPendingTicket(${ticket.order_id}, ${ticket.ticket_id})" class="primary" style="margin: 0; padding: 0.25rem 1rem;">Start</button>
            </td>
        `;
        
        tbodyEl.appendChild(row);
    });
}

async function startPendingTicket(orderId, ticketId) {
    try {
        await changeTicketStatusByIds(orderId, ticketId, "in_progress");
        loadPage(); 
    } catch (error) {
        alert("Failed to start ticket: " + error.message);
    }
}

// --- IN PROGRESS TICKETS ---
function renderInProgressTickets(tickets, tbodyEl) {
    tbodyEl.innerHTML = ""; 

    if (!tickets || tickets.length === 0) {
        tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: gray;"><em>No tickets currently in progress.</em></td></tr>`;
        return;
    }

    tickets.sort((a, b) => {
        const timeA = a.time_at_creation ? new Date(a.time_at_creation).getTime() : 0;
        const timeB = b.time_at_creation ? new Date(b.time_at_creation).getTime() : 0;
        return timeA - timeB; 
    });

    tickets.forEach(ticket => {
        const row = document.createElement("tr");

        let timeString = "Unknown";
        if (ticket.time_at_creation) {
            timeString = new Date(ticket.time_at_creation).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        }

        const editorName = ticket.last_editor || "Unknown";

        row.innerHTML = `
            <td>${timeString}</td>
            <td>${ticket.ticket_id}</td>
            <td>${editorName}</td>
            <td>
                <button onclick="window.location.href='/ticket_view?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;">View</button>
            </td>
            <td>
                <button onclick="window.location.href='/ticket_edit?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;">Edit</button>
            </td>
            <td>
                <button onclick="completeInProgressTicket(${ticket.order_id}, ${ticket.ticket_id})" class="primary" style="margin: 0; padding: 0.25rem 1rem;">Complete</button>
            </td>
        `;
        
        tbodyEl.appendChild(row);
    });
}

async function completeInProgressTicket(orderId, ticketId) {
    try {
        await changeTicketStatusByIds(orderId, ticketId, "completed");
        loadPage(); 
    } catch (error) {
        alert("Failed to complete ticket: " + error.message);
    }
}

// --- COMPLETED TICKETS ---
function renderCompletedTickets(tickets, tbodyEl) {
    tbodyEl.innerHTML = ""; 

    if (!tickets || tickets.length === 0) {
        tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align: center; color: gray;"><em>No completed tickets yet.</em></td></tr>`;
        return;
    }

    tickets.sort((a, b) => {
        const timeA = a.time_at_creation ? new Date(a.time_at_creation).getTime() : 0;
        const timeB = b.time_at_creation ? new Date(b.time_at_creation).getTime() : 0;
        return timeB - timeA; 
    });

    tickets = tickets.slice(0, 10);

    tickets.forEach(ticket => {
        const row = document.createElement("tr");

        let timeString = "Unknown";
        if (ticket.time_at_creation) {
            timeString = new Date(ticket.time_at_creation).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        }

        const editorName = ticket.last_editor || "Unknown";

        row.innerHTML = `
            <td>${timeString}</td>
            <td>${ticket.ticket_id}</td>
            <td>${editorName}</td>
            <td>
                <button onclick="window.location.href='/ticket_view?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;">View</button>
            </td>
            <td>
                <button onclick="window.location.href='/ticket_edit?order_id=${ticket.order_id}&ticket_id=${ticket.ticket_id}&destination=${ticket.destination}'" class="primary" style="margin: 0; padding: 0.25rem 1rem;S">Edit</button>
            </td>
            <td>
                <button onclick="reopenCompletedTicket(${ticket.order_id}, ${ticket.ticket_id})" class="primary" style="margin: 0; padding: 0.25rem 1rem;">Reopen</button>
            </td>
        `;
        
        tbodyEl.appendChild(row);
    });
}

async function reopenCompletedTicket(orderId, ticketId) {
    try {
        await changeTicketStatusByIds(orderId, ticketId, "pending");
        loadPage(); 
    } catch (error) {
        alert("Failed to reopen ticket: " + error.message);
    }
}

window.onload = loadPage;