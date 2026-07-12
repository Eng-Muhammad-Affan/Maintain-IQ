
        const defaultAssets = [
            { id: "ast-1", code: "PROJ-101", name: "Classroom Main Projector", location: "Block-A Auditorium Room", status: "Operational", reportedBy: "N/A", techAssigned: "None" },
            { id: "ast-2", code: "AC-502", name: "Inverter Air Conditioner 2-Ton", location: "Faculty Lounge South", status: "Operational", reportedBy: "N/A", techAssigned: "None" },
            { id: "ast-3", code: "LAB-PC-08", name: "Workstation Desktop Node", location: "GenAI Research Cluster Lab", status: "Operational", reportedBy: "N/A", techAssigned: "None" }
        ];

        const defaultInspectionSchedules = [
            { id: "sched-1", title: "Quarterly HVAC Inspection", type: "Quarterly", location: "Block-A", dueDate: "2026-07-20", priority: "High", status: "Upcoming", details: [] },
            { id: "sched-2", title: "Monthly Fire Alarm Review", type: "Monthly", location: "Main Corridor", dueDate: "2026-07-25", priority: "Medium", status: "Scheduled", details: [] },
            { id: "sched-3", title: "Emergency Generator Test", type: "Emergency", location: "Power Bay", dueDate: "2026-07-16", priority: "High", status: "Needs Attention", details: [] }
        ];

        // Seed Users Account Database
        const defaultUsers = [
            { username: "admin", password: "123", role: "admin" },
            { username: "tech1", password: "123", role: "technician", name: "Engr. Asif Khan" },
            { username: "tech2", password: "123", role: "technician", name: "Zain Ahmed" }
        ];

        function safeGetStoredValue(key, fallback) {
            try {
                const value = localStorage.getItem(key);
                return value ? JSON.parse(value) : fallback;
            } catch (error) {
                console.warn(`Could not read ${key}:`, error);
                return fallback;
            }
        }

        function safeSetStoredValue(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch (error) {
                console.warn(`Could not save ${key}:`, error);
            }
        }

        let assets = safeGetStoredValue('mIQ_assets4', defaultAssets);
        let issues = safeGetStoredValue('mIQ_issues4', []);
        let globalLogs = safeGetStoredValue('mIQ_logs4', []);
        let systemUsers = safeGetStoredValue('mIQ_users4', defaultUsers);
        let inspectionSchedules = safeGetStoredValue('mIQ_schedules4', defaultInspectionSchedules);
        inspectionSchedules = Array.isArray(inspectionSchedules)
            ? inspectionSchedules.map(schedule => ({ ...schedule, details: Array.isArray(schedule.details) ? schedule.details : [] }))
            : defaultInspectionSchedules.map(schedule => ({ ...schedule, details: [] }));

        let loggedInSession = safeGetStoredValue('mIQ_session', null);
        let activeModuleView = "dashboard";

        // Toggle Auth tabs (Login vs Signup)
        function toggleAuthView(view) {
            const loginForm = document.getElementById('loginForm');
            const signupForm = document.getElementById('signupForm');
            const tabLogin = document.getElementById('authTab-login');
            const tabSignup = document.getElementById('authTab-signup');

            if(view === 'login') {
                loginForm.classList.remove('hidden');
                signupForm.classList.add('hidden');
                tabLogin.className = "w-1/2 pb-3 text-blue-600 border-b-2 border-blue-600";
                tabSignup.className = "w-1/2 pb-3 text-slate-400 hover:text-slate-600";
            } else {
                loginForm.classList.add('hidden');
                signupForm.classList.remove('hidden');
                tabLogin.className = "w-1/2 pb-3 text-slate-400 hover:text-slate-600";
                tabSignup.className = "w-1/2 pb-3 text-green-600 border-b-2 border-green-600";
            }
        }

        // Handle Signup Security Form
        function handleSystemSignup(e) {
            e.preventDefault();
            const role = document.getElementById('signupRole').value;
            const user = document.getElementById('signupUser').value.trim();
            const pass = document.getElementById('signupPass').value;
            const confirmPass = document.getElementById('signupConfirmPass').value;

            if(pass !== confirmPass) {
                alert(" Passwords do not match!");
                return;
            }

            if(systemUsers.some(u => u.username.toLowerCase() === user.toLowerCase())) {
                alert(" Username already registered!");
                return;
            }

            systemUsers.push({
                username: user,
                password: pass,
                role: role,
                name: role === 'technician' ? `Tech: ${user}` : 'Admin Node'
            });

            safeSetStoredValue('mIQ_users4', systemUsers);
            alert("Account created successfully! Please Sign In now.");
            e.target.reset();
            toggleAuthView('login');
        }

        // Handle Secure Login Form Verification
        function handleSystemLogin(e) {
            e.preventDefault();
            const selectedRole = document.getElementById('loginRole').value;
            const userInput = document.getElementById('loginUser').value.trim();
            const passInput = document.getElementById('loginPass').value;

            const targetAccount = systemUsers.find(u => u.username.toLowerCase() === userInput.toLowerCase() && u.role === selectedRole);

            if(!targetAccount || targetAccount.password !== passInput) {
                alert(" Invalid Credentials! Role, Username, or Password text is incorrect.");
                return;
            }

            // Set Active Session Security
            loggedInSession = {
                username: targetAccount.username,
                role: targetAccount.role,
                name: targetAccount.name || targetAccount.username
            };
            safeSetStoredValue('mIQ_session', loggedInSession);
            
            e.target.reset();
            initializeDashboardView();
        }

        function accessAsPublicDashboard() {
            loggedInSession = { role: 'public', name: 'Public Monitor Viewer' };
            initializeDashboardView();
        }

        function initializeDashboardView() {
            document.getElementById('loginGateScreen').classList.add('hidden');
            document.getElementById('mainApplicationDashboard').classList.remove('hidden');

            const badge = document.getElementById('currentSessionBadge');
            const adminTab = document.getElementById('modTab-adminPanel');
            const techTab = document.getElementById('modTab-techPanel');
            const registerAssetBtn = document.getElementById('adminRegisterAssetBtn');

            if (loggedInSession.role === 'admin') {
                badge.innerText = ` Admin: ${loggedInSession.name}`;
                badge.className = "bg-blue-900 border border-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-300";
                adminTab.classList.remove('hidden');
                techTab.classList.add('hidden');
                registerAssetBtn.classList.remove('hidden');
            } else if (loggedInSession.role === 'technician') {
                badge.innerText = ` Tech: ${loggedInSession.name}`;
                badge.className = "bg-green-900 border border-green-700 px-3 py-1.5 rounded-lg text-xs font-bold text-green-300";
                adminTab.classList.add('hidden');
                techTab.classList.remove('hidden'); // Show Workspaces
                registerAssetBtn.classList.add('hidden');
            } else {
                badge.innerText = "Public Monitor View";
                badge.className = "bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400";
                adminTab.classList.add('hidden');
                techTab.classList.add('hidden');
                registerAssetBtn.classList.add('hidden');
            }

            switchViewModule('dashboard');
        }

        function logoutSystemGate() {
            loggedInSession = null;
            localStorage.removeItem('mIQ_session');
            document.getElementById('mainApplicationDashboard').classList.add('hidden');
            document.getElementById('loginGateScreen').classList.remove('hidden');
            toggleAuthView('login');
        }

        function syncLocalStorageEngine() {
            safeSetStoredValue('mIQ_assets4', assets);
            safeSetStoredValue('mIQ_issues4', issues);
            safeSetStoredValue('mIQ_logs4', globalLogs);
            safeSetStoredValue('mIQ_schedules4', inspectionSchedules);
        }

        function switchViewModule(moduleId) {
            activeModuleView = moduleId;
            ['dashboard', 'assets', 'schedules', 'technicians', 'adminPanel', 'techPanel'].forEach(s => {
                const tab = document.getElementById(`modTab-${s}`);
                const view = document.getElementById(`moduleView-${s}`);
                if (s === moduleId) {
                    tab.className = "px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white shadow";
                    view.classList.remove('hidden');
                } else {
                    tab.className = "px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100" + 
                        ((s === 'adminPanel' || s === 'techPanel') ? ' border border-dashed' : '');
                    if (s === 'adminPanel') tab.classList.add('border-blue-400');
                    if (s === 'techPanel') tab.classList.add('border-green-500');
                    view.classList.add('hidden');
                }
            });
            renderAppEngine();
        }

        function toggleModal(id, open) {
            const el = document.getElementById(id);
            if (open) el.classList.remove('hidden');
            else el.classList.add('hidden');
        }

        // --- DETAILED ASSETS DIAGNOSTIC MODAL ---
        function triggerDetailedAssetAnalysis(assetId) {
            const asset = assets.find(a => a.id === assetId);
            if (!asset) return;

            document.getElementById('dtlAssetName').innerText = asset.name;
            document.getElementById('dtlAssetCode').innerText = asset.code;
            document.getElementById('dtlAssetLoc').innerText = ` ${asset.location}`;
            
            const badge = document.getElementById('dtlAssetStatus');
            badge.innerText = asset.status;
            badge.className = `inline-block mt-0.5 font-bold px-2 py-0.5 rounded-full text-[10px] ${getStatusTheme(asset.status)}`;

            const historyContainer = document.getElementById('dtlHistoryLogBox');
            historyContainer.innerHTML = '';

            const logs = globalLogs.filter(l => l.assetCode === asset.code);
            if(logs.length === 0) {
                historyContainer.innerHTML = `<p class="text-slate-400 italic">No structural events logged yet.</p>`;
            } else {
                logs.slice().reverse().forEach(l => {
                    historyContainer.insertAdjacentHTML('beforeend', `
                        <div class="bg-white p-2.5 rounded-lg border shadow-sm">
                            <div class="flex justify-between border-b pb-1 text-[10px]">
                                <span class="font-bold text-blue-600">${l.reportId}</span>
                                <span class="text-slate-400 font-mono">${l.timestamp}</span>
                            </div>
                            <p class="font-medium text-slate-700 mt-1"><span class="text-slate-400 font-black text-[9px] block">State</span> ${l.status}</p>
                            <p class="text-slate-500 italic">"${l.details}"</p>
                            <p class="text-[10px] text-slate-400 font-semibold">👤 Logged By: ${l.techName}</p>
                        </div>
                    `);
                });
            }
            toggleModal('assetDetailViewerModal', true);
        }

        // --- PUBLIC COMPLAIN RECORD PIPELINE ---
        function openPublicPage(assetId) {
            const asset = assets.find(a => a.id === assetId);
            if (!asset) return;
            document.getElementById('issueAssetId').value = assetId;
            document.getElementById('pubAssetName').innerText = asset.name;
            document.getElementById('pubAssetCode').innerText = `Code: ${asset.code}`;
            document.getElementById('pubAssetLoc').innerText = `Location: ${asset.location}`;
            toggleModal('publicAssetModal', true);
        }

        function submitNewIssue(e) {
            e.preventDefault();
            const assetId = document.getElementById('issueAssetId').value;
            const title = document.getElementById('issueTitle').value.trim();
            const reporter = document.getElementById('issueReporter').value.trim();

            const asset = assets.find(a => a.id === assetId);
            if (!asset) return;

            asset.status = "Issue Reported";
            asset.reportedBy = reporter;
            asset.techAssigned = "Awaiting Admin Action";

            const reportID = 'REQ-' + Math.floor(1000 + Math.random() * 9000);
            const ts = new Date().toLocaleString();

            issues.push({ id: 'iss-' + Date.now(), reportId: reportID, assetId, title, reporter, date: ts, assignedTech: 'Awaiting Admin Action' });

            globalLogs.push({
                reportId: reportID, assetCode: asset.code, assetName: asset.name, region: asset.location,
                techName: `User: ${reporter}`, timestamp: ts, status: 'Issue Reported', details: title
            });

            syncLocalStorageEngine();
            toggleModal('publicAssetModal', false);
            e.target.reset();
            renderAppEngine();
        }

        // --- ADMIN ASSIGNMENT WORKFLOW ---
        function openAdminAssignConsole(issueId) {
            document.getElementById('adminIssueId').value = issueId;
            const dropdown = document.getElementById('assignTechNameDropdown');
            dropdown.innerHTML = '';
            
            // Fetch registered technicians dynamically from users matrix
            const techs = systemUsers.filter(u => u.role === 'technician');
            if(techs.length === 0) {
                dropdown.insertAdjacentHTML('beforeend', `<option value="">No registered technicians found!</option>`);
            } else {
                techs.forEach(t => {
                    dropdown.insertAdjacentHTML('beforeend', `<option value="${t.name || t.username}">${t.name || t.username}</option>`);
                });
            }
            toggleModal('adminAssignModal', true);
        }

        function assignTechnicianAction(e) {
            e.preventDefault();
            const issueId = document.getElementById('adminIssueId').value;
            const techName = document.getElementById('assignTechNameDropdown').value;

            if(!techName) return;

            const issue = issues.find(i => i.id === issueId);
            if (!issue) return;

            issue.assignedTech = techName;
            const asset = assets.find(a => a.id === issue.assetId);
            if(asset) asset.techAssigned = techName;

            const ts = new Date().toLocaleString();
            globalLogs.push({
                reportId: issue.reportId, assetCode: asset ? asset.code : 'N/A', assetName: asset ? asset.name : 'N/A',
                region: asset ? asset.location : 'N/A', techName: `Admin Controller`, timestamp: ts, status: 'Technician Assigned', details: `Assigned task to ${techName}`
            });

            syncLocalStorageEngine();
            toggleModal('adminAssignModal', false);
            renderAppEngine();
        }

        // --- INSPECTION SCHEDULE WORKFLOW ---
        function openScheduleCreateModal() {
            document.getElementById('scheduleTitle').value = '';
            document.getElementById('scheduleType').value = 'Quarterly';
            document.getElementById('scheduleLocation').value = '';
            document.getElementById('scheduleDueDate').value = '';
            document.getElementById('schedulePriority').value = 'High';
            toggleModal('scheduleCreateModal', true);
        }

        function createInspectionSchedule(e) {
            e.preventDefault();
            const title = document.getElementById('scheduleTitle').value.trim();
            const type = document.getElementById('scheduleType').value;
            const location = document.getElementById('scheduleLocation').value.trim();
            const dueDate = document.getElementById('scheduleDueDate').value;
            const priority = document.getElementById('schedulePriority').value;

            if (!title || !location || !dueDate) return;

            inspectionSchedules.unshift({
                id: 'sched-' + Date.now(),
                title,
                type,
                location,
                dueDate,
                priority,
                status: 'Scheduled',
                details: []
            });

            syncLocalStorageEngine();
            toggleModal('scheduleCreateModal', false);
            e.target.reset();
            renderAppEngine();
        }

        function openInspectionDetailModal(scheduleId) {
            const schedule = inspectionSchedules.find(item => item.id === scheduleId);
            if (!schedule) return;

            document.getElementById('inspectionScheduleId').value = scheduleId;
            document.getElementById('inspectionDate').value = new Date().toISOString().split('T')[0];
            document.getElementById('inspectionStatus').value = 'Completed';
            document.getElementById('inspectionInspector').value = '';
            document.getElementById('inspectionNotes').value = '';
            toggleModal('inspectionDetailModal', true);
        }

        function saveInspectionDetail(e) {
            e.preventDefault();
            const scheduleId = document.getElementById('inspectionScheduleId').value;
            const inspectionDate = document.getElementById('inspectionDate').value;
            const inspectionStatus = document.getElementById('inspectionStatus').value;
            const inspectorName = document.getElementById('inspectionInspector').value.trim();
            const notes = document.getElementById('inspectionNotes').value.trim();

            const schedule = inspectionSchedules.find(item => item.id === scheduleId);
            if (!schedule) return;

            schedule.details.unshift({
                id: 'insp-' + Date.now(),
                date: inspectionDate,
                status: inspectionStatus,
                inspectorName,
                notes
            });
            schedule.status = inspectionStatus;
            schedule.lastInspectionDate = inspectionDate;
            schedule.lastInspectionNotes = notes;

            syncLocalStorageEngine();
            toggleModal('inspectionDetailModal', false);
            e.target.reset();
            renderAppEngine();
        }

        // --- TECHNICIAN CONSOLE RESOLVE ---
        function openTechConsole(issueId) {
            const issue = issues.find(i => i.id === issueId);
            if (!issue) return;
            document.getElementById('techIssueId').value = issueId;
            document.getElementById('techAssetTitle').innerText = `Work Request: ${issue.reportId}`;
            toggleModal('techModal', true);
        }

        function resolveActiveIssue(e) {
            e.preventDefault();
            const issueId = document.getElementById('techIssueId').value;
            const targetStatus = document.getElementById('techStatusUpdate').value;
            const notes = document.getElementById('techNotes').value.trim();

            const issueIdx = issues.findIndex(i => i.id === issueId);
            if (issueIdx === -1) return;

            const issue = issues[issueIdx];
            const asset = assets.find(a => a.id === issue.assetId);
            if (!asset) return;

            const ts = new Date().toLocaleString();
            if (targetStatus === 'Resolved') {
                asset.status = "Operational";
                asset.techAssigned = "None";
                globalLogs.push({
                    reportId: issue.reportId, assetCode: asset.code, assetName: asset.name, region: asset.location,
                    techName: issue.assignedTech, timestamp: ts, status: 'Resolved & Complete', details: notes
                });
                issues.splice(issueIdx, 1);
            } else {
                asset.status = targetStatus;
                globalLogs.push({
                    reportId: issue.reportId, assetCode: asset.code, assetName: asset.name, region: asset.location,
                    techName: issue.assignedTech, timestamp: ts, status: targetStatus, details: notes
                });
            }

            syncLocalStorageEngine();
            toggleModal('techModal', false);
            e.target.reset();
            renderAppEngine();
        }

        // --- APP ENGINE ENGINE RENDERING ---
        function renderAppEngine() {
            document.getElementById('statTotalAssets').innerText = assets.length;
            document.getElementById('statReported').innerText = assets.filter(a => a.status === 'Issue Reported').length;
            document.getElementById('statMaintenance').innerText = assets.filter(a => a.status === 'Under Maintenance').length;
            document.getElementById('statCompleted').innerText = globalLogs.filter(l => l.status === 'Resolved & Complete').length;

            if (activeModuleView === 'dashboard') {
                const query = document.getElementById('searchInput').value.toLowerCase();
                const filter = document.getElementById('statusFilter').value;
                const grid = document.getElementById('assetsGrid');
                grid.innerHTML = '';

                let filtered = assets.filter(a => (a.name.toLowerCase().includes(query) || a.location.toLowerCase().includes(query)) && (filter === 'All' || a.status === filter));

                filtered.forEach(a => {
                    grid.insertAdjacentHTML('beforeend', `
                        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-blue-400 cursor-pointer transition" onclick="openPublicPage('${a.id}')">
                            <div>
                                <div class="flex justify-between items-start mb-2">
                                    <span class="font-mono text-xs font-bold bg-slate-100 border px-2 py-0.5 rounded text-slate-500">${a.code}</span>
                                    <span class="text-xs font-bold px-2 py-0.5 rounded-full ${getStatusTheme(a.status)}">${a.status}</span>
                                </div>
                                <h4 class="font-bold text-slate-900 mb-1">${a.name}</h4>
                                <p class="text-xs text-slate-400">📍 Location: ${a.location}</p>
                            </div>
                            <button class="w-full mt-4 bg-red-50 text-red-700 font-bold text-xs py-2 rounded transition">Report Issue</button>
                        </div>
                    `);
                });

                const ledger = document.getElementById('masterAuditLedgerBody');
                ledger.innerHTML = '';
                globalLogs.slice().reverse().forEach(log => {
                    ledger.insertAdjacentHTML('beforeend', `
                        <tr class="hover:bg-slate-50 text-[11px]">
                            <td class="p-3 font-mono font-bold text-blue-600">${log.reportId}</td>
                            <td class="p-3 font-semibold">[${log.assetCode}] ${log.assetName}</td>
                            <td class="p-3 text-slate-500">📍 ${log.region}</td>
                            <td class="p-3 text-slate-600 font-bold">${log.techName}</td>
                            <td class="p-3 font-mono text-slate-400">${log.timestamp}</td>
                            <td class="p-3 text-right"><span class="px-2 py-0.5 border rounded-full font-bold text-[9px] bg-slate-50">${log.status}</span></td>
                        </tr>
                    `);
                });
            }

            if (activeModuleView === 'assets') {
                const regBody = document.getElementById('assetsRegistryTableBody');
                regBody.innerHTML = '';
                assets.forEach(a => {
                    regBody.insertAdjacentHTML('beforeend', `
                        <tr class="hover:bg-slate-50/80 transition">
                            <td class="p-4 font-mono font-bold text-blue-600">${a.code}</td>
                            <td class="p-4 font-bold text-slate-900">${a.name}</td>
                            <td class="p-4 text-slate-500">📍 ${a.location}</td>
                            <td class="p-4 text-slate-600 font-semibold">👤 ${a.reportedBy || 'None'}</td>
                            <td class="p-4 text-blue-600 font-bold">🔧 ${a.techAssigned || 'None'}</td>
                            <td class="p-4"><span class="px-2 py-0.5 rounded-full font-bold text-[10px] ${getStatusTheme(a.status)}">${a.status}</span></td>
                            <td class="p-4 text-center">
                                <button onclick="triggerDetailedAssetAnalysis('${a.id}')" class="bg-slate-900 text-white font-bold text-[11px] px-3 py-1 rounded-md transition shadow-sm">
                                    🔬 Open Details
                                </button>
                            </td>
                        </tr>
                    `);
                });
            }

            if (activeModuleView === 'schedules') {
                const quarterlyBox = document.getElementById('scheduleBox-Quarterly');
                const monthlyBox = document.getElementById('scheduleBox-Monthly');
                const emergencyBox = document.getElementById('scheduleBox-Emergency');

                quarterlyBox.innerHTML = '';
                monthlyBox.innerHTML = '';
                emergencyBox.innerHTML = '';

                inspectionSchedules.forEach(schedule => {
                    const latestDetail = schedule.details && schedule.details.length > 0 ? schedule.details[0] : null;
                    const detailPreview = latestDetail
                        ? `<p class="text-[10px] text-slate-600 mt-2"> ${latestDetail.status} • ${latestDetail.date}<br>${latestDetail.notes}</p>`
                        : '<p class="text-[10px] text-slate-400 mt-2">No inspection results added yet.</p>';

                    const card = `
                        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
                            <div class="flex justify-between items-start gap-2">
                                <div>
                                    <h4 class="font-bold text-sm text-slate-900">${schedule.title}</h4>
                                    <p class="text-[11px] text-slate-500 mt-1"> ${schedule.location}</p>
                                </div>
                                <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-100 text-blue-700">${schedule.priority}</span>
                            </div>
                            <div class="mt-3 flex justify-between text-[10px] text-slate-500">
                                <span>Due: ${schedule.dueDate}</span>
                                <span class="font-semibold text-slate-700">${schedule.status}</span>
                            </div>
                            <div class="mt-2">${detailPreview}</div>
                            <button onclick="openInspectionDetailModal('${schedule.id}')" class="w-full mt-3 bg-green-600 text-white text-[11px] font-bold py-2 rounded-lg shadow-sm">
                                ➕ Add Inspection Detail
                            </button>
                        </div>
                    `;

                    if (schedule.type === 'Quarterly') quarterlyBox.insertAdjacentHTML('beforeend', card);
                    else if (schedule.type === 'Monthly') monthlyBox.insertAdjacentHTML('beforeend', card);
                    else emergencyBox.insertAdjacentHTML('beforeend', card);
                });
            }

            if (activeModuleView === 'technicians') {
                const techGrid = document.getElementById('techniciansGridContainer');
                techGrid.innerHTML = '';

                const techProfiles = systemUsers.filter(user => user.role === 'technician');
                if (techProfiles.length === 0) {
                    techGrid.innerHTML = '<div class="col-span-2 text-center p-6 text-xs text-slate-400 bg-white rounded-xl">No technician profiles available.</div>';
                } else {
                    techProfiles.forEach(tech => {
                        const completedTasks = globalLogs.filter(log => log.techName.includes(tech.name || tech.username) && log.status === 'Resolved & Complete').length;
                        const assignedTasks = issues.filter(issue => issue.assignedTech === (tech.name || tech.username)).length;
                        const performance = Math.min(99, 92 + completedTasks);
                        const availability = assignedTasks > 0 ? 'Busy' : 'Ready';
                        const availabilityClasses = availability === 'Busy' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700';

                        techGrid.insertAdjacentHTML('beforeend', `
                            <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                                <div class="flex justify-between items-start">
                                    <div>
                                        <h3 class="font-black text-slate-900">${tech.name || tech.username}</h3>
                                        <p class="text-xs text-slate-500 mt-1">${tech.username}</p>
                                    </div>
                                    <span class="text-[10px] font-bold px-2 py-1 rounded-full ${availabilityClasses}">${availability}</span>
                                </div>
                                <div class="mt-4 grid grid-cols-3 gap-3 text-center">
                                    <div class="bg-slate-50 rounded-lg p-2">
                                        <div class="text-lg font-black text-slate-900">${performance}%</div>
                                        <div class="text-[10px] uppercase text-slate-400">Score</div>
                                    </div>
                                    <div class="bg-slate-50 rounded-lg p-2">
                                        <div class="text-lg font-black text-slate-900">${completedTasks}</div>
                                        <div class="text-[10px] uppercase text-slate-400">Resolved</div>
                                    </div>
                                    <div class="bg-slate-50 rounded-lg p-2">
                                        <div class="text-lg font-black text-slate-900">${assignedTasks}</div>
                                        <div class="text-[10px] uppercase text-slate-400">Assigned</div>
                                    </div>
                                </div>
                            </div>
                        `);
                    });
                }
            }

            // MODULE 5: ADMIN PIPELINE QUEUE
            if (activeModuleView === 'adminPanel') {
                const adminList = document.getElementById('adminIssuesList');
                adminList.innerHTML = '';
                if (issues.length === 0) {
                    adminList.innerHTML = `<div class="col-span-2 text-center p-6 text-xs text-slate-400 bg-white rounded-xl font-medium">No active maintenance work-orders.</div>`;
                } else {
                    issues.forEach(i => {
                        let actionBtn = '';
                        if (i.assignedTech === 'Awaiting Admin Action') {
                            actionBtn = `<button onclick="openAdminAssignConsole('${i.id}')" class="bg-blue-600 text-white px-3 py-1 rounded text-xs font-bold shadow">Assign Tech</button>`;
                        } else {
                            actionBtn = `<span class="text-xs font-bold text-slate-400 italic">Assigned to ${i.assignedTech}</span>`;
                        }

                        adminList.insertAdjacentHTML('beforeend', `
                            <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                                <div>
                                    <div class="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                                        <span>${i.reportId}</span>
                                        <span>👤 User: ${i.reporter}</span>
                                    </div>
                                    <h4 class="font-bold text-slate-900 text-sm mb-1">${i.title}</h4>
                                </div>
                                <div class="mt-4 flex justify-between items-center border-t pt-2">
                                    <span class="text-[9px] text-slate-400 font-mono">${i.date}</span>
                                    ${actionBtn}
                                </div>
                            </div>
                        `);
                    });
                }
            }

            // MODULE 6: TECHNICIAN ACTIVE LEDGER MATRIX (DYNAMIC SYSTEM FILTER FOR ASSIGNED TECH LOGGED IN)
            if (activeModuleView === 'techPanel') {
                const techList = document.getElementById('techIssuesList');
                techList.innerHTML = '';
                
                // FILTER: Only show tasks assigned specifically to the logged-in Technician account
                const currentTechName = loggedInSession ? loggedInSession.name : "";
                const activeTechOrders = issues.filter(i => i.assignedTech === currentTechName);
                
                if (activeTechOrders.length === 0) {
                    techList.innerHTML = `<div class="col-span-2 text-center p-6 text-xs border border-dashed text-slate-400 bg-white rounded-xl font-medium">No tasks assigned to your workspace right now.</div>`;
                } else {
                    activeTechOrders.forEach(i => {
                        techList.insertAdjacentHTML('beforeend', `
                            <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                                <div>
                                    <div class="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                                        <span>${i.reportId}</span>
                                        <span class="font-bold text-green-600">🔧 Assigned Workspace Task</span>
                                    </div>
                                    <h4 class="font-bold text-slate-900 text-sm mb-1">${i.title}</h4>
                                </div>
                                <div class="mt-4 flex justify-between items-center border-t pt-2">
                                    <span class="text-[9px] text-slate-400 font-mono">${i.date}</span>
                                    <button onclick="openTechConsole('${i.id}')" class="bg-green-600 text-white px-3 py-1 rounded text-xs font-bold shadow">Update / Resolve Task</button>
                                </div>
                            </div>
                        `);
                    });
                }
            }
        }

        function getStatusTheme(status) {
            switch(status) {
                case 'Operational': return 'bg-green-100 text-green-800 border-green-200';
                case 'Issue Reported': return 'bg-red-100 text-red-800 border-red-200';
                case 'Under Maintenance': return 'bg-amber-100 text-amber-800 border-amber-200';
                default: return 'bg-slate-100 text-slate-800';
            }
        }

        function createNewAsset(e) {
            e.preventDefault();
            const code = document.getElementById('newAssetCode').value.trim().toUpperCase();
            const name = document.getElementById('newAssetName').value.trim();
            const location = document.getElementById('newAssetLocation').value.trim();

            if (assets.some(a => a.code === code)) {
                alert(`Asset code "${code}" exists.`);
                return;
            }

            assets.push({ id: 'ast-' + Date.now(), code, name, location, status: "Operational", reportedBy: "N/A", techAssigned: "None" });
            syncLocalStorageEngine();
            toggleModal('addAssetModal', false);
            e.target.reset();
            renderAppEngine();
        }

        window.onload = function() {
            if (loggedInSession) {
                initializeDashboardView();
            } else {
                renderAppEngine();
            }
        };
    