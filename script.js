// ===== Data Storage using localStorage =====
const TEAMS_KEY = 'cyberpashto_teams';
const MEMBERS_KEY = 'cyberpashto_members';
const THEME_KEY = 'cyberpashto_theme';

let teamsData = [];
let membersData = [];
let currentEditingTeamId = null;
let currentEditingMemberId = null;
let currentStatusMemberId = null;
let selectedTeamId = null;

// ===== localStorage Helper Functions =====
function saveToLocalStorage() {
    try {
        localStorage.setItem(TEAMS_KEY, JSON.stringify(teamsData));
        localStorage.setItem(MEMBERS_KEY, JSON.stringify(membersData));
    } catch (e) {
        console.error('Error saving to localStorage:', e);
        alert('Failed to save data. Please check your browser settings.');
    }
}

function loadFromLocalStorage() {
    try {
        const teams = localStorage.getItem(TEAMS_KEY);
        const members = localStorage.getItem(MEMBERS_KEY);
        
        if (teams) {
            teamsData = JSON.parse(teams);
        } else {
            // Initialize with sample data if no data exists
            initSampleData();
        }
        
        if (members) {
            membersData = JSON.parse(members);
        } else if (teamsData.length > 0) {
            // Add sample members if teams exist but no members
            initSampleMembers();
        }
    } catch (e) {
        console.error('Error loading from localStorage:', e);
        initSampleData();
    }
}

function initSampleData() {
    teamsData = [
        { id: 1, name: 'Development Team', description: 'Frontend and Backend developers working on core products' },
        { id: 2, name: 'Design Team', description: 'UI/UX designers creating beautiful interfaces' }
    ];
    saveToLocalStorage();
}

function initSampleMembers() {
    membersData = [
        { id: 1, name: 'Fawad Bacha', email: 'fawad_bacha@cyberpashto.com', role: 'Developer', teamId: 1, status: 'Available' },
        { id: 2, name: 'Ali', email: 'ali@cyberpashto.com', role: 'Designer', teamId: 2, status: 'Busy' },
        { id: 3, name: 'Ameer Muavia', email: 'ameer_muavia@cyberpashto.com', role: 'Developer', teamId: 1, status: 'Available' }
    ];
    saveToLocalStorage();
}

// ===== Theme Management =====
function initTheme() {
    try {
        const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    } catch (e) {
        document.documentElement.setAttribute('data-theme', 'light');
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    try {
        localStorage.setItem(THEME_KEY, newTheme);
    } catch (e) {
        console.error('Error saving theme:', e);
    }
}

// ===== Team Functions =====
function showTeamModal(teamId = null) {
    const modal = document.getElementById('teamModal');
    const form = document.getElementById('teamForm');
    const title = document.getElementById('teamModalTitle');
    
    if (teamId) {
        const team = teamsData.find(t => t.id === teamId);
        if (team) {
            document.getElementById('teamId').value = team.id;
            document.getElementById('teamName').value = team.name;
            document.getElementById('teamDescription').value = team.description;
            title.textContent = 'Edit Team';
            currentEditingTeamId = teamId;
        }
    } else {
        form.reset();
        document.getElementById('teamId').value = '';
        title.textContent = 'Add Team';
        currentEditingTeamId = null;
    }
    
    modal.classList.add('active');
}

function saveTeam(e) {
    e.preventDefault();
    
    const id = document.getElementById('teamId').value;
    const name = document.getElementById('teamName').value.trim();
    const description = document.getElementById('teamDescription').value.trim();
    
    if (!name || !description) {
        alert('Please fill in all fields');
        return;
    }
    
    if (id) {
        // Update existing team
        const index = teamsData.findIndex(t => t.id === parseInt(id));
        if (index !== -1) {
            teamsData[index] = { ...teamsData[index], name, description };
        }
    } else {
        // Add new team
        const newTeam = {
            id: Date.now(),
            name,
            description
        };
        teamsData.push(newTeam);
    }
    
    saveToLocalStorage();
    closeModal('teamModal');
    loadTeamsTable();
    loadTeamsList();
    updateStats();
    
    // Show success message
    showNotification('Team saved successfully!');
}

function deleteTeam(teamId) {
    if (confirm('Are you sure you want to delete this team? All members will be unassigned.')) {
        teamsData = teamsData.filter(t => t.id !== teamId);
        // Remove team assignment from members
        membersData.forEach(m => {
            if (m.teamId === teamId) {
                m.teamId = null;
            }
        });
        saveToLocalStorage();
        loadTeamsTable();
        loadTeamsList();
        loadMembersTable();
        updateStats();
        
        showNotification('Team deleted successfully!');
    }
}

function loadTeamsTable() {
    const tbody = document.querySelector('#teamsTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (teamsData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No teams yet. Click "Add Team" to create one.</td></tr>';
        return;
    }
    
    teamsData.forEach(team => {
        const memberCount = membersData.filter(m => m.teamId === team.id).length;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${team.name}</strong></td>
            <td>${team.description}</td>
            <td><span class="badge">${memberCount} members</span></td>
            <td>
                <div class="actions-cell">
                    <button class="btn btn-edit" onclick="showTeamModal(${team.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteTeam(${team.id})">Delete</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ===== Member Functions =====
function showMemberModal(memberId = null) {
    const modal = document.getElementById('memberModal');
    const form = document.getElementById('memberForm');
    const title = document.getElementById('memberModalTitle');
    const teamSelect = document.getElementById('memberTeam');
    
    // Populate team dropdown
    teamSelect.innerHTML = '<option value="">Select Team</option>';
    teamsData.forEach(team => {
        const option = document.createElement('option');
        option.value = team.id;
        option.textContent = team.name;
        teamSelect.appendChild(option);
    });
    
    if (teamsData.length === 0) {
        alert('Please create a team first before adding members.');
        return;
    }
    
    if (memberId) {
        const member = membersData.find(m => m.id === memberId);
        if (member) {
            document.getElementById('memberId').value = member.id;
            document.getElementById('memberName').value = member.name;
            document.getElementById('memberEmail').value = member.email;
            document.getElementById('memberRole').value = member.role;
            document.getElementById('memberTeam').value = member.teamId || '';
            title.textContent = 'Edit Member';
            currentEditingMemberId = memberId;
        }
    } else {
        form.reset();
        document.getElementById('memberId').value = '';
        title.textContent = 'Add Member';
        currentEditingMemberId = null;
    }
    
    modal.classList.add('active');
}

function saveMember(e) {
    e.preventDefault();
    
    const id = document.getElementById('memberId').value;
    const name = document.getElementById('memberName').value.trim();
    const email = document.getElementById('memberEmail').value.trim();
    const role = document.getElementById('memberRole').value;
    const teamId = parseInt(document.getElementById('memberTeam').value);
    
    if (!name || !email || !role || !teamId) {
        alert('Please fill in all fields');
        return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Please enter a valid email address');
        return;
    }
    
    if (id) {
        // Update existing member
        const index = membersData.findIndex(m => m.id === parseInt(id));
        if (index !== -1) {
            membersData[index] = { ...membersData[index], name, email, role, teamId };
        }
    } else {
        // Add new member
        const newMember = {
            id: Date.now(),
            name,
            email,
            role,
            teamId,
            status: 'Available'
        };
        membersData.push(newMember);
    }
    
    saveToLocalStorage();
    closeModal('memberModal');
    loadMembersTable();
    if (selectedTeamId) {
        loadTeamDetails(selectedTeamId);
    }
    updateStats();
    
    showNotification('Member saved successfully!');
}

function deleteMember(memberId) {
    if (confirm('Are you sure you want to delete this member?')) {
        membersData = membersData.filter(m => m.id !== memberId);
        saveToLocalStorage();
        loadMembersTable();
        if (selectedTeamId) {
            loadTeamDetails(selectedTeamId);
        }
        updateStats();
        
        showNotification('Member deleted successfully!');
    }
}

function loadMembersTable() {
    const tbody = document.querySelector('#membersTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    const searchTerm = document.getElementById('searchMember')?.value.toLowerCase() || '';
    const roleFilter = document.getElementById('filterRole')?.value || '';
    
    let filteredMembers = membersData.filter(member => {
        const matchesSearch = member.name.toLowerCase().includes(searchTerm) || 
                            member.email.toLowerCase().includes(searchTerm);
        const matchesRole = !roleFilter || member.role === roleFilter;
        return matchesSearch && matchesRole;
    });
    
    if (filteredMembers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No members found. Click "Add Member" to create one.</td></tr>';
        return;
    }
    
    filteredMembers.forEach(member => {
        const team = teamsData.find(t => t.id === member.teamId);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${member.name}</strong></td>
            <td>${member.email}</td>
            <td>${member.role}</td>
            <td>${team ? team.name : 'Unassigned'}</td>
            <td><span class="badge status-${member.status.toLowerCase().replace(' ', '-')}">${member.status}</span></td>
            <td>
                <div class="actions-cell">
                    <button class="btn btn-edit" onclick="showMemberModal(${member.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteMember(${member.id})">Delete</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterMembers() {
    loadMembersTable();
}

// ===== Team Page Functions =====
function loadTeamsList() {
    const teamsList = document.getElementById('teamsList');
    if (!teamsList) return;
    
    teamsList.innerHTML = '';
    
    if (teamsData.length === 0) {
        teamsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem;">No teams available. Create teams from the Admin page.</p>';
        return;
    }
    
    teamsData.forEach(team => {
        const memberCount = membersData.filter(m => m.teamId === team.id).length;
        const div = document.createElement('div');
        div.className = `team-item ${selectedTeamId === team.id ? 'active' : ''}`;
        div.onclick = () => selectTeam(team.id);
        div.innerHTML = `
            <h3>${team.name}</h3>
            <p>${memberCount} members</p>
        `;
        teamsList.appendChild(div);
    });
}

function selectTeam(teamId) {
    selectedTeamId = teamId;
    loadTeamsList();
    loadTeamDetails(teamId);
}

function loadTeamDetails(teamId) {
    const noTeamSelected = document.getElementById('noTeamSelected');
    const teamDetails = document.getElementById('teamDetails');
    
    if (!teamId || !teamDetails) return;
    
    const team = teamsData.find(t => t.id === teamId);
    if (!team) return;
    
    noTeamSelected.style.display = 'none';
    teamDetails.style.display = 'block';
    
    document.getElementById('detailTeamName').textContent = team.name;
    document.getElementById('detailTeamDescription').textContent = team.description;
    
    const teamMembers = membersData.filter(m => m.teamId === teamId);
    document.getElementById('memberCount').textContent = `${teamMembers.length} Members`;
    
    const membersGrid = document.getElementById('membersGrid');
    membersGrid.innerHTML = '';
    
    if (teamMembers.length === 0) {
        membersGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No members in this team yet. Add members from the Admin page.</p>';
        return;
    }
    
    teamMembers.forEach(member => {
        const card = document.createElement('div');
        card.className = 'member-card';
        card.innerHTML = `
            <div class="member-header">
                <div class="member-info">
                    <h3>${member.name}</h3>
                    <div class="member-role">${member.role}</div>
                    <div class="member-email">${member.email}</div>
                </div>
                <span class="badge status-${member.status.toLowerCase().replace(' ', '-')}">${member.status}</span>
            </div>
            <button class="update-status-btn" onclick="showStatusModal(${member.id})">Update Status</button>
        `;
        membersGrid.appendChild(card);
    });
}

function showStatusModal(memberId) {
    currentStatusMemberId = memberId;
    const modal = document.getElementById('statusModal');
    modal.classList.add('active');
}

function updateMemberStatus(status) {
    if (currentStatusMemberId) {
        const index = membersData.findIndex(m => m.id === currentStatusMemberId);
        if (index !== -1) {
            membersData[index].status = status;
            saveToLocalStorage();
            if (selectedTeamId) {
                loadTeamDetails(selectedTeamId);
            }
            loadMembersTable();
            showNotification(`Status updated to ${status}`);
        }
    }
    closeModal('statusModal');
}

// ===== Stats Functions =====
function updateStats() {
    const totalTeamsEl = document.getElementById('totalTeams');
    const totalMembersEl = document.getElementById('totalMembers');
    
    if (totalTeamsEl) totalTeamsEl.textContent = teamsData.length;
    if (totalMembersEl) totalMembersEl.textContent = membersData.length;
}

// ===== Export to CSV =====
function exportToCSV() {
    if (membersData.length === 0) {
        alert('No data to export!');
        return;
    }
    
    let csv = 'Name,Email,Role,Team,Status\n';
    
    membersData.forEach(member => {
        const team = teamsData.find(t => t.id === member.teamId);
        csv += `"${member.name}","${member.email}","${member.role}","${team ? team.name : 'Unassigned'}","${member.status}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `team-members-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showNotification('Data exported successfully!');
}

// ===== Notification System =====
function showNotification(message) {
    // Remove existing notification if any
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ===== Modal Functions =====
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
}

// ===== Clear All Data Function (for testing) =====
function clearAllData() {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone!')) {
        localStorage.removeItem(TEAMS_KEY);
        localStorage.removeItem(MEMBERS_KEY);
        teamsData = [];
        membersData = [];
        loadTeamsTable();
        loadMembersTable();
        loadTeamsList();
        updateStats();
        showNotification('All data cleared!');
    }
}

// ===== Event Listeners =====
document.addEventListener('DOMContentLoaded', function() {
    initTheme();
    loadFromLocalStorage();
    
    // Load tables and lists
    loadTeamsTable();
    loadMembersTable();
    loadTeamsList();
    updateStats();
    
    // Form submissions
    const teamForm = document.getElementById('teamForm');
    if (teamForm) {
        teamForm.addEventListener('submit', saveTeam);
    }
    
    const memberForm = document.getElementById('memberForm');
    if (memberForm) {
        memberForm.addEventListener('submit', saveMember);
    }
    
    // Search functionality
    const searchInput = document.getElementById('searchMember');
    if (searchInput) {
        searchInput.addEventListener('input', filterMembers);
    }
    
    console.log('%c✅ Cyber Pashto Team Management System Loaded', 'color: #4f46e5; font-size: 16px; font-weight: bold;');
    console.log('%cData is now persisting with localStorage!', 'color: #10b981; font-size: 14px;');
});