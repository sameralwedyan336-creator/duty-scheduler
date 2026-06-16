// ==================== STATE MANAGEMENT ====================
const state = {
    employees: [],
    leaves: [],
    schedule: {},
    settings: {
        month: new Date().getMonth(),
        year: new Date().getFullYear(),
        nightShiftSize: 4
    }
};

const SHIFT_TYPES = {
    M: 'Morning',
    E: 'Evening',
    N: 'Night',
    OFF: 'OFF',
    AL: 'Annual Leave'
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    setupEventListeners();
    initializeSettings();
    renderEmployeeList();
    renderLeaveList();
});

// ==================== LOCAL STORAGE ====================
function loadFromStorage() {
    const stored = localStorage.getItem('dutySchedulerData');
    if (stored) {
        const data = JSON.parse(stored);
        state.employees = data.employees || [];
        state.leaves = data.leaves || [];
        state.schedule = data.schedule || {};
        state.settings = data.settings || state.settings;
    }
}

function saveToStorage() {
    localStorage.setItem('dutySchedulerData', JSON.stringify(state));
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            switchTab(tabName);
        });
    });

    // Employee Management
    document.getElementById('addEmployeeBtn').addEventListener('click', showEmployeeForm);
    document.getElementById('cancelEmployeeBtn').addEventListener('click', hideEmployeeForm);
    document.getElementById('employeeFormElement').addEventListener('submit', handleEmployeeSubmit);

    // Leave Management
    document.getElementById('addLeaveBtn').addEventListener('click', showLeaveForm);
    document.getElementById('cancelLeaveBtn').addEventListener('click', hideLeaveForm);
    document.getElementById('leaveFormElement').addEventListener('submit', handleLeaveSubmit);

    // Settings
    document.getElementById('generateScheduleBtn').addEventListener('click', generateSchedule);
    document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);
    document.getElementById('exportScheduleBtn').addEventListener('click', exportSchedule);
    document.getElementById('clearScheduleBtn').addEventListener('click', clearSchedule);
}

function initializeSettings() {
    const now = new Date();
    document.getElementById('settingsMonth').value = state.settings.month;
    document.getElementById('settingsYear').value = state.settings.year;
    document.getElementById('nightShiftSize').value = state.settings.nightShiftSize;
}

// ==================== TAB MANAGEMENT ====================
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Refresh content if needed
    if (tabName === 'schedule') {
        renderSchedule();
    } else if (tabName === 'stats') {
        renderStatistics();
    }
}

// ==================== EMPLOYEE MANAGEMENT ====================
function showEmployeeForm() {
    document.getElementById('employeeForm').style.display = 'block';
    document.getElementById('employeeFormElement').reset();
    document.getElementById('empActive').checked = true;
}

function hideEmployeeForm() {
    document.getElementById('employeeForm').style.display = 'none';
}

function handleEmployeeSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('empName').value.trim();
    const gender = document.getElementById('empGender').value;
    const offCount = parseInt(document.getElementById('empOffCount').value);
    const active = document.getElementById('empActive').checked;

    if (!name || !gender) {
        alert('Please fill in all required fields');
        return;
    }

    const employee = {
        id: Date.now(),
        name,
        gender,
        offCount,
        active
    };

    state.employees.push(employee);
    saveToStorage();
    renderEmployeeList();
    hideEmployeeForm();
    showAlert('Employee added successfully', 'success');
}

function deleteEmployee(id) {
    if (confirm('Are you sure you want to delete this employee?')) {
        state.employees = state.employees.filter(e => e.id !== id);
        state.leaves = state.leaves.filter(l => l.employeeId !== id);
        saveToStorage();
        renderEmployeeList();
        renderLeaveList();
        showAlert('Employee deleted successfully', 'success');
    }
}

function renderEmployeeList() {
    const tbody = document.getElementById('employeeList');
    tbody.innerHTML = '';

    if (state.employees.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="no-data">No employees yet. Add one to get started!</td></tr>';
        updateLeaveEmployeeSelect();
        return;
    }

    state.employees.forEach(emp => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${emp.name}</td>
            <td>${emp.gender}</td>
            <td>${emp.offCount}</td>
            <td><span class="badge ${emp.active ? 'badge-success' : 'badge-danger'}">${emp.active ? 'Active' : 'Inactive'}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-primary" onclick="editEmployee(${emp.id})">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${emp.id})">Delete</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    updateLeaveEmployeeSelect();
}

function editEmployee(id) {
    const employee = state.employees.find(e => e.id === id);
    if (!employee) return;

    document.getElementById('empName').value = employee.name;
    document.getElementById('empGender').value = employee.gender;
    document.getElementById('empOffCount').value = employee.offCount;
    document.getElementById('empActive').checked = employee.active;

    showEmployeeForm();

    const originalSubmit = document.getElementById('employeeFormElement').onsubmit;
    document.getElementById('employeeFormElement').onsubmit = (e) => {
        e.preventDefault();

        employee.name = document.getElementById('empName').value.trim();
        employee.gender = document.getElementById('empGender').value;
        employee.offCount = parseInt(document.getElementById('empOffCount').value);
        employee.active = document.getElementById('empActive').checked;

        saveToStorage();
        renderEmployeeList();
        hideEmployeeForm();
        document.getElementById('employeeFormElement').onsubmit = originalSubmit;
        showAlert('Employee updated successfully', 'success');
    };
}

// ==================== ANNUAL LEAVE MANAGEMENT ====================
function showLeaveForm() {
    document.getElementById('leaveForm').style.display = 'block';
    document.getElementById('leaveFormElement').reset();
}

function hideLeaveForm() {
    document.getElementById('leaveForm').style.display = 'none';
}

function updateLeaveEmployeeSelect() {
    const select = document.getElementById('leaveEmployee');
    const activeEmployees = state.employees.filter(e => e.active);

    const currentValue = select.value;
    select.innerHTML = '<option value="">Select Employee</option>';

    activeEmployees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = emp.name;
        select.appendChild(option);
    });

    select.value = currentValue;
}

function handleLeaveSubmit(e) {
    e.preventDefault();

    const employeeId = parseInt(document.getElementById('leaveEmployee').value);
    const startDate = document.getElementById('leaveStart').value;
    const endDate = document.getElementById('leaveEnd').value;

    if (!employeeId || !startDate || !endDate) {
        alert('Please fill in all required fields');
        return;
    }

    if (new Date(startDate) > new Date(endDate)) {
        alert('Start date must be before end date');
        return;
    }

    const leave = {
        id: Date.now(),
        employeeId,
        startDate,
        endDate
    };

    state.leaves.push(leave);
    saveToStorage();
    renderLeaveList();
    hideLeaveForm();
    showAlert('Leave added successfully', 'success');
}

function deleteLeave(id) {
    if (confirm('Are you sure you want to delete this leave?')) {
        state.leaves = state.leaves.filter(l => l.id !== id);
        saveToStorage();
        renderLeaveList();
        showAlert('Leave deleted successfully', 'success');
    }
}

function renderLeaveList() {
    const tbody = document.getElementById('leaveList');
    tbody.innerHTML = '';

    if (state.leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="no-data">No annual leaves scheduled yet.</td></tr>';
        return;
    }

    state.leaves.forEach(leave => {
        const employee = state.employees.find(e => e.id === leave.employeeId);
        if (!employee) return;

        const start = new Date(leave.startDate);
        const end = new Date(leave.endDate);
        const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${employee.name}</td>
            <td>${formatDate(leave.startDate)}</td>
            <td>${formatDate(leave.endDate)}</td>
            <td>${days} days</td>
            <td>
                <button class="btn btn-sm btn-danger" onclick="deleteLeave(${leave.id})">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ==================== SCHEDULE GENERATION ====================
function generateSchedule() {
    if (state.employees.length === 0) {
        alert('Please add employees first');
        return;
    }

    const month = parseInt(document.getElementById('settingsMonth').value);
    const year = parseInt(document.getElementById('settingsYear').value);
    state.settings.month = month;
    state.settings.year = year;
    state.settings.nightShiftSize = parseInt(document.getElementById('nightShiftSize').value);

    saveToStorage();

    const schedule = createSchedule(month, year);
    state.schedule = schedule;
    saveToStorage();

    switchTab('schedule');
    showAlert('Schedule generated successfully!', 'success');
}

function createSchedule(month, year) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const activeEmployees = state.employees.filter(e => e.active);

    if (activeEmployees.length === 0) {
        alert('No active employees available');
        return {};
    }

    // Initialize schedule
    const schedule = {};
    activeEmployees.forEach(emp => {
        schedule[emp.id] = {};
        for (let day = 1; day <= daysInMonth; day++) {
            schedule[emp.id][day] = null;
        }
    });

    // Mark annual leaves
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month, day);
        activeEmployees.forEach(emp => {
            const isOnLeave = state.leaves.some(leave => {
                const leaveStart = new Date(leave.startDate);
                const leaveEnd = new Date(leave.endDate);
                return leave.employeeId === emp.id &&
                    currentDate >= leaveStart &&
                    currentDate <= leaveEnd;
            });
            if (isOnLeave) {
                schedule[emp.id][day] = 'AL';
            }
        });
    }

    // Assign OFF days
    assignOffDays(schedule, activeEmployees, daysInMonth);

    // Assign night shifts
    assignNightShifts(schedule, activeEmployees, daysInMonth, month, year);

    // Assign morning and evening shifts
    assignMorningEveningShifts(schedule, activeEmployees, daysInMonth, month, year);

    return schedule;
}

function assignOffDays(schedule, employees, daysInMonth) {
    employees.forEach(emp => {
        let offCount = emp.offCount;
        let assigned = 0;
        
        // Calculate gap between OFF days
        const gap = Math.floor(daysInMonth / (offCount + 1));
        let offDay = gap;
        
        // Distribute OFF days evenly throughout the month
        for (let i = 0; i < offCount; i++) {
            while (offDay <= daysInMonth && schedule[emp.id][offDay] !== null) {
                offDay++;
            }
            
            if (offDay <= daysInMonth) {
                schedule[emp.id][offDay] = 'OFF';
                offDay += gap;
                assigned++;
            }
        }
        
        // If we couldn't assign all OFF days due to conflicts, assign remaining
        for (let day = 1; day <= daysInMonth && assigned < offCount; day++) {
            if (schedule[emp.id][day] === null) {
                schedule[emp.id][day] = 'OFF';
                assigned++;
            }
        }
    });
}

function assignNightShifts(schedule, employees, daysInMonth, month, year) {
    const nightShiftSize = state.settings.nightShiftSize;
    const maleNeeded = nightShiftSize === 4 ? 2 : 3;
    const femaleNeeded = nightShiftSize === 4 ? 2 : 2;

    // Track consecutive nights
    const consecutiveNights = {};
    employees.forEach(emp => {
        consecutiveNights[emp.id] = 0;
    });

    for (let day = 1; day <= daysInMonth; day++) {
        const availableMales = [];
        const availableFemales = [];

        employees.forEach(emp => {
            if (schedule[emp.id][day] === null) {
                // Check recovery rule
                if (day > 1 && schedule[emp.id][day - 1] === 'N') {
                    // Cannot work morning after night
                    return;
                }

                // Check consecutive nights limit
                if (consecutiveNights[emp.id] >= 3) {
                    return;
                }

                if (emp.gender === 'Male') {
                    availableMales.push(emp);
                } else {
                    availableFemales.push(emp);
                }
            }
        });

        // Sort by night shift count to ensure fair distribution
        availableMales.sort((a, b) => countShifts(schedule, a.id, 'N') - countShifts(schedule, b.id, 'N'));
        availableFemales.sort((a, b) => countShifts(schedule, a.id, 'N') - countShifts(schedule, b.id, 'N'));

        // Assign night shifts
        for (let i = 0; i < Math.min(maleNeeded, availableMales.length); i++) {
            schedule[availableMales[i].id][day] = 'N';
            consecutiveNights[availableMales[i].id]++;
        }

        for (let i = 0; i < Math.min(femaleNeeded, availableFemales.length); i++) {
            schedule[availableFemales[i].id][day] = 'N';
            consecutiveNights[availableFemales[i].id]++;
        }

        // Reset consecutive counter for those not working night
        employees.forEach(emp => {
            if (schedule[emp.id][day] !== 'N' && schedule[emp.id][day] !== null) {
                consecutiveNights[emp.id] = 0;
            }
        });
    }
}

function assignMorningEveningShifts(schedule, employees, daysInMonth, month, year) {
    for (let day = 1; day <= daysInMonth; day++) {
        const available = [];
        const availableEvening = [];

        employees.forEach(emp => {
            if (schedule[emp.id][day] === null) {
                available.push(emp);
                availableEvening.push(emp);
            } else if (schedule[emp.id][day] === 'N' && day < daysInMonth) {
                // Day after night can do evening
                availableEvening.push(emp);
            }
        });

        // Assign morning and evening to balance
        const shiftCounts = {};
        employees.forEach(emp => {
            shiftCounts[emp.id] = { M: countShifts(schedule, emp.id, 'M'), E: countShifts(schedule, emp.id, 'E') };
        });

        available.sort((a, b) => shiftCounts[a.id].M - shiftCounts[b.id].M);
        availableEvening.sort((a, b) => {
            if (schedule[a.id][day] === 'N') return -1; // Prefer evening for night recovery
            if (schedule[b.id][day] === 'N') return 1;
            return shiftCounts[a.id].E - shiftCounts[b.id].E;
        });

        // Assign roughly half morning, half evening
        const morningCount = Math.ceil(available.length / 2);
        for (let i = 0; i < morningCount && i < available.length; i++) {
            if (schedule[available[i].id][day] === null) {
                schedule[available[i].id][day] = 'M';
            }
        }

        for (let i = morningCount; i < available.length; i++) {
            if (schedule[available[i].id][day] === null) {
                schedule[available[i].id][day] = 'E';
            }
        }
    }
}

function countShifts(schedule, employeeId, shiftType) {
    let count = 0;
    for (const day in schedule[employeeId]) {
        if (schedule[employeeId][day] === shiftType) count++;
    }
    return count;
}

// ==================== SCHEDULE RENDERING ====================
function renderSchedule() {
    const container = document.getElementById('scheduleContainer');
    const info = document.getElementById('scheduleInfo');

    if (Object.keys(state.schedule).length === 0) {
        container.innerHTML = '<div class="no-data">No schedule generated yet. Go to Settings to generate one.</div>';
        info.innerHTML = '';
        return;
    }

    const month = state.settings.month;
    const year = state.settings.year;
    const monthName = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    info.innerHTML = `📅 ${monthName} - Night Shift Size: ${state.settings.nightShiftSize}`;

    const activeEmployees = state.employees.filter(e => e.active);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = '<table class="schedule-table"><thead><tr><th>Employee</th>';
    for (let day = 1; day <= daysInMonth; day++) {
        const dayName = new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'short' });
        html += `<th>${dayName}<br>${day}</th>`;
    }
    html += '</tr></thead><tbody>';

    activeEmployees.forEach(emp => {
        html += `<tr><td>${emp.name}</td>`;
        for (let day = 1; day <= daysInMonth; day++) {
            const shift = state.schedule[emp.id]?.[day] || '';
            const shiftClass = shift ? `shift shift-${shift}` : 'shift shift-empty';
            const shiftLabel = shift || '-';
            html += `<td><div class="${shiftClass}">${shiftLabel}</div></td>`;
        }
        html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

function exportToExcel() {
    if (Object.keys(state.schedule).length === 0) {
        alert('No schedule to export');
        return;
    }

    const activeEmployees = state.employees.filter(e => e.active);
    const daysInMonth = new Date(state.settings.year, state.settings.month + 1, 0).getDate();
    const month = state.settings.month + 1;
    const year = state.settings.year;

    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // ========== SCHEDULE SHEET ==========
    const scheduleData = [];
    
    // Header row
    const headerRow = ['Employee'];
    for (let day = 1; day <= daysInMonth; day++) {
        headerRow.push(`Day ${day}`);
    }
    scheduleData.push(headerRow);

    // Data rows
    activeEmployees.forEach(emp => {
        const row = [emp.name];
        for (let day = 1; day <= daysInMonth; day++) {
            const shift = state.schedule[emp.id]?.[day] || '';
            row.push(shift);
        }
        scheduleData.push(row);
    });

    const scheduleWs = XLSX.utils.aoa_to_sheet(scheduleData);
    XLSX.utils.book_append_sheet(wb, scheduleWs, "Schedule");

    // ========== STATISTICS SHEET ==========
    const statsData = [];
    
    // Title
    statsData.push(['SHIFT STATISTICS', `${new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`]);
    statsData.push([]);

    // Daily shift breakdown
    statsData.push(['Daily Shift Breakdown']);
    statsData.push(['Day', 'M (Morning)', 'E (Evening)', 'N (Night)', 'OFF', 'AL', 'Total']);

    for (let day = 1; day <= daysInMonth; day++) {
        const dayStats = { M: 0, E: 0, N: 0, OFF: 0, AL: 0 };
        activeEmployees.forEach(emp => {
            const shift = state.schedule[emp.id]?.[day];
            if (shift && dayStats.hasOwnProperty(shift)) {
                dayStats[shift]++;
            }
        });
        const total = dayStats.M + dayStats.E + dayStats.N + dayStats.OFF + dayStats.AL;
        const dayName = new Date(year, month - 1, day).toLocaleDateString('en-US', { weekday: 'short' });
        statsData.push([
            `Day ${day} (${dayName})`,
            dayStats.M,
            dayStats.E,
            dayStats.N,
            dayStats.OFF,
            dayStats.AL,
            total
        ]);
    }

    statsData.push([]);

    // Shift totals with gender breakdown
    statsData.push(['SHIFT TOTALS WITH GENDER BREAKDOWN']);
    statsData.push(['Shift Type', 'Total', 'Male', 'Female', '']);

    const shiftTotals = {
        M: { total: 0, male: 0, female: 0 },
        E: { total: 0, male: 0, female: 0 },
        N: { total: 0, male: 0, female: 0 },
        OFF: { total: 0, male: 0, female: 0 },
        AL: { total: 0, male: 0, female: 0 }
    };

    activeEmployees.forEach(emp => {
        for (const day in state.schedule[emp.id]) {
            const shift = state.schedule[emp.id][day];
            if (shift && shiftTotals.hasOwnProperty(shift)) {
                shiftTotals[shift].total++;
                if (emp.gender === 'Male') {
                    shiftTotals[shift].male++;
                } else {
                    shiftTotals[shift].female++;
                }
            }
        }
    });

    statsData.push(['Morning (M)', shiftTotals.M.total, shiftTotals.M.male, shiftTotals.M.female, '']);
    statsData.push(['Evening (E)', shiftTotals.E.total, shiftTotals.E.male, shiftTotals.E.female, '']);
    statsData.push(['Night (N)', shiftTotals.N.total, shiftTotals.N.male, shiftTotals.N.female, '']);
    statsData.push(['OFF Days', shiftTotals.OFF.total, shiftTotals.OFF.male, shiftTotals.OFF.female, '']);
    statsData.push(['Annual Leave (AL)', shiftTotals.AL.total, shiftTotals.AL.male, shiftTotals.AL.female, '']);

    statsData.push([]);
    statsData.push([]);

    // Employee breakdown
    statsData.push(['EMPLOYEE SHIFT BREAKDOWN']);
    statsData.push(['Employee', 'Gender', 'M', 'E', 'N', 'OFF', 'AL', 'Total']);

    activeEmployees.forEach(emp => {
        const empStats = { M: 0, E: 0, N: 0, OFF: 0, AL: 0 };
        for (const day in state.schedule[emp.id]) {
            const shift = state.schedule[emp.id][day];
            if (shift && empStats.hasOwnProperty(shift)) {
                empStats[shift]++;
            }
        }
        const total = empStats.M + empStats.E + empStats.N + empStats.OFF + empStats.AL;
        statsData.push([
            emp.name,
            emp.gender,
            empStats.M,
            empStats.E,
            empStats.N,
            empStats.OFF,
            empStats.AL,
            total
        ]);
    });

    const statsWs = XLSX.utils.aoa_to_sheet(statsData);
    XLSX.utils.book_append_sheet(wb, statsWs, "Statistics");

    // Write file
    XLSX.writeFile(wb, `duty_schedule_${month}_${year}.xlsx`);
    showAlert('📥 Schedule exported as Excel file successfully!', 'success');
}

function exportSchedule() {
    if (Object.keys(state.schedule).length === 0) {
        alert('No schedule to export');
        return;
    }

    const activeEmployees = state.employees.filter(e => e.active);
    const daysInMonth = new Date(state.settings.year, state.settings.month + 1, 0).getDate();
    const month = state.settings.month + 1;
    const year = state.settings.year;

    let csv = 'Employee,';
    for (let day = 1; day <= daysInMonth; day++) {
        csv += `Day ${day},`;
    }
    csv += '\n';

    activeEmployees.forEach(emp => {
        csv += emp.name + ',';
        for (let day = 1; day <= daysInMonth; day++) {
            const shift = state.schedule[emp.id]?.[day] || '';
            csv += shift + ',';
        }
        csv += '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schedule_${month}_${year}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    showAlert('📥 Schedule exported as CSV', 'success');
}

function clearSchedule() {
    if (confirm('Are you sure you want to clear the schedule?')) {
        state.schedule = {};
        saveToStorage();
        renderSchedule();
        showAlert('Schedule cleared', 'success');
    }
}

// ==================== STATISTICS ====================
function renderStatistics() {
    const container = document.getElementById('statsContainer');

    if (Object.keys(state.schedule).length === 0) {
        container.innerHTML = '<div class="no-data">No schedule generated yet.</div>';
        return;
    }

    const activeEmployees = state.employees.filter(e => e.active);
    let html = '';

    // Overall statistics
    const stats = {
        M: 0,
        E: 0,
        N: 0,
        OFF: 0,
        AL: 0
    };

    activeEmployees.forEach(emp => {
        for (const day in state.schedule[emp.id]) {
            const shift = state.schedule[emp.id][day];
            if (shift && stats.hasOwnProperty(shift)) {
                stats[shift]++;
            }
        }
    });

    html += `
        <div class="stat-card">
            <div class="stat-label">MORNING SHIFTS</div>
            <div class="stat-value">${stats.M}</div>
        </div>
        <div class="stat-card" style="background: linear-gradient(135deg, #f39c12, #e67e22);">
            <div class="stat-label">EVENING SHIFTS</div>
            <div class="stat-value">${stats.E}</div>
        </div>
        <div class="stat-card" style="background: linear-gradient(135deg, #2c3e50, #34495e);">
            <div class="stat-label">NIGHT SHIFTS</div>
            <div class="stat-value">${stats.N}</div>
        </div>
        <div class="stat-card" style="background: linear-gradient(135deg, #27ae60, #229954);">
            <div class="stat-label">OFF DAYS</div>
            <div class="stat-value">${stats.OFF}</div>
        </div>
        <div class="stat-card" style="background: linear-gradient(135deg, #e74c3c, #c0392b);">
            <div class="stat-label">ANNUAL LEAVES</div>
            <div class="stat-value">${stats.AL}</div>
        </div>
    `;

    // Shift breakdown with gender
    html += '<h3 style="margin-top: 30px; margin-bottom: 20px;">📊 Shift Breakdown by Gender</h3>';
    html += '<div class="shift-breakdown-cards">';

    const shiftStats = calculateShiftByGender();

    html += `
        <div class="shift-breakdown-card">
            <div class="shift-type">🌅 Morning Shifts (M)</div>
            <div class="gender-stats">
                <div><span class="gender-label">Total:</span> <strong>${shiftStats.M.total}</strong></div>
                <div><span class="gender-label">👨 Male:</span> <strong>${shiftStats.M.male}</strong></div>
                <div><span class="gender-label">👩 Female:</span> <strong>${shiftStats.M.female}</strong></div>
            </div>
        </div>
        <div class="shift-breakdown-card">
            <div class="shift-type">🌆 Evening Shifts (E)</div>
            <div class="gender-stats">
                <div><span class="gender-label">Total:</span> <strong>${shiftStats.E.total}</strong></div>
                <div><span class="gender-label">👨 Male:</span> <strong>${shiftStats.E.male}</strong></div>
                <div><span class="gender-label">👩 Female:</span> <strong>${shiftStats.E.female}</strong></div>
            </div>
        </div>
        <div class="shift-breakdown-card">
            <div class="shift-type">🌙 Night Shifts (N)</div>
            <div class="gender-stats">
                <div><span class="gender-label">Total:</span> <strong>${shiftStats.N.total}</strong></div>
                <div><span class="gender-label">👨 Male:</span> <strong>${shiftStats.N.male}</strong></div>
                <div><span class="gender-label">👩 Female:</span> <strong>${shiftStats.N.female}</strong></div>
            </div>
        </div>
        <div class="shift-breakdown-card">
            <div class="shift-type">✅ OFF Days</div>
            <div class="gender-stats">
                <div><span class="gender-label">Total:</span> <strong>${shiftStats.OFF.total}</strong></div>
                <div><span class="gender-label">👨 Male:</span> <strong>${shiftStats.OFF.male}</strong></div>
                <div><span class="gender-label">👩 Female:</span> <strong>${shiftStats.OFF.female}</strong></div>
            </div>
        </div>
    `;

    html += '</div>';

    // Employee statistics
    html += '<h3 style="margin-top: 30px; margin-bottom: 20px;">Employee Breakdown</h3>';
    html += '<div class="stats-container">';

    activeEmployees.forEach(emp => {
        const empStats = {
            M: 0,
            E: 0,
            N: 0,
            OFF: 0,
            AL: 0
        };

        for (const day in state.schedule[emp.id]) {
            const shift = state.schedule[emp.id][day];
            if (shift && empStats.hasOwnProperty(shift)) {
                empStats[shift]++;
            }
        }

        html += `
            <div class="stat-card stat-employee-card">
                <div class="stat-label">${emp.name} (${emp.gender})</div>
                <div class="stat-breakdown">
                    <div>
                        <div style="background: #3498db; padding: 8px 12px; border-radius: 5px; color: white;">M: ${empStats.M}</div>
                        <div class="stat-breakdown-label">Morning</div>
                    </div>
                    <div>
                        <div style="background: #f39c12; padding: 8px 12px; border-radius: 5px; color: white;">E: ${empStats.E}</div>
                        <div class="stat-breakdown-label">Evening</div>
                    </div>
                    <div>
                        <div style="background: #2c3e50; padding: 8px 12px; border-radius: 5px; color: white;">N: ${empStats.N}</div>
                        <div class="stat-breakdown-label">Night</div>
                    </div>
                    <div>
                        <div style="background: #27ae60; padding: 8px 12px; border-radius: 5px; color: white;">OFF: ${empStats.OFF}</div>
                        <div class="stat-breakdown-label">OFF</div>
                    </div>
                    <div>
                        <div style="background: #e74c3c; padding: 8px 12px; border-radius: 5px; color: white;">AL: ${empStats.AL}</div>
                        <div class="stat-breakdown-label">Leave</div>
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function calculateShiftByGender() {
    const activeEmployees = state.employees.filter(e => e.active);
    
    const result = {
        M: { total: 0, male: 0, female: 0 },
        E: { total: 0, male: 0, female: 0 },
        N: { total: 0, male: 0, female: 0 },
        OFF: { total: 0, male: 0, female: 0 }
    };

    activeEmployees.forEach(emp => {
        for (const day in state.schedule[emp.id]) {
            const shift = state.schedule[emp.id][day];
            if (result.hasOwnProperty(shift)) {
                result[shift].total++;
                if (emp.gender === 'Male') {
                    result[shift].male++;
                } else {
                    result[shift].female++;
                }
            }
        }
    });

    return result;
}

// ==================== UTILITY FUNCTIONS ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function showAlert(message, type = 'info') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;

    const container = document.querySelector('.tab-content.active');
    if (container) {
        container.insertBefore(alert, container.firstChild);

        setTimeout(() => {
            alert.remove();
        }, 3000);
    }
}

// Add styles for badges
const style = document.createElement('style');
style.textContent = `
    .badge {
        display: inline-block;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 0.85em;
        font-weight: 600;
    }
    .badge-success {
        background: #d4edda;
        color: #155724;
    }
    .badge-danger {
        background: #f8d7da;
        color: #721c24;
    }
    
    .shift-breakdown-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 20px;
        margin: 20px 0;
    }
    
    .shift-breakdown-card {
        background: white;
        border: 2px solid #667eea;
        border-radius: 10px;
        padding: 20px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    
    .shift-type {
        font-size: 1.2em;
        font-weight: 700;
        color: #667eea;
        margin-bottom: 15px;
        border-bottom: 2px solid #667eea;
        padding-bottom: 10px;
    }
    
    .gender-stats {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    
    .gender-stats div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px;
        background: #f8f9fa;
        border-radius: 5px;
    }
    
    .gender-label {
        font-weight: 600;
        color: #2c3e50;
    }
`;
document.head.appendChild(style);
