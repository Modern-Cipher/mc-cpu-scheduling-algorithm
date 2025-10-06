/**
 * CPU Scheduling Simulator
 * Idle visual width fixed to 80px, ticks/labels aligned to boundaries,
 * algo badge shown, stacked-label logic kept compatible.
 */
document.addEventListener('DOMContentLoaded', () => {
    const algorithmSelect = document.getElementById('algorithm-select');
    const algoSelectInfo = document.getElementById('algo-select-info');
    const timeQuantumInput = document.getElementById('time-quantum');
    const priorityInput = document.getElementById('priority');
    const processIdInput = document.getElementById('process-id');
    const arrivalTimeInput = document.getElementById('arrival-time');
    const burstTimeInput = document.getElementById('burst-time');
    const addProcessBtn = document.getElementById('add-process-btn');
    const calculateBtn = document.getElementById('calculate-btn');
    const resetBtn = document.getElementById('reset-btn');
    // const printBtn = document.getElementById('print-btn');
    const processTableBody = document.getElementById('process-table-body');
    const resultsContainer = document.getElementById('results-container');

    const ganttChart = document.getElementById('gantt-chart');
    const ganttLabels = document.getElementById('gantt-labels');
    const algoTitle = document.getElementById('algo-title');

    const resultsTableBody = document.getElementById('results-table-body');
    const avgTurnaroundTimeEl = document.getElementById('avg-turnaround-time');
    const avgWaitingTimeEl = document.getElementById('avg-waiting-time');

    const editProcessModalEl = document.getElementById('editProcessModal');
    const editProcessModal = new bootstrap.Modal(editProcessModalEl);
    const saveEditBtn = document.getElementById('save-edit-btn');
    const editProcessIdStorage = document.getElementById('edit-process-id-storage');
    const editArrivalTimeInput = document.getElementById('edit-arrival-time');
    const editBurstTimeInput = document.getElementById('edit-burst-time');
    const editPriorityInput = document.getElementById('edit-priority');
    const editPriorityContainer = document.getElementById('edit-priority-container');

    let processes = [];
    const processNameCounts = {};

    initializePopovers();
    const algoDescriptions = {
        fcfs: "First-Come, First-Served: The simplest algorithm. Processes are handled in the order they arrive, just like a queue at a store.",
        sjf: "Shortest Job First: A smart approach where the process with the smallest Burst Time is chosen next to minimize waiting time.",
        srtf: "Shortest Remaining Time First: A preemptive version of SJF. If a new process arrives with less remaining time than the current process, the CPU switches to the new one.",
        priority_np: "Priority (Non-Preemptive): Each process is given a priority level. The process with the highest priority (lowest number) runs next and finishes completely.",
        priority_p: "Priority (Preemptive): The highest priority process gets the CPU. A running process can be interrupted if a new process with a higher priority arrives.",
        rr: "Round Robin: Ensures fairness. Each process gets a small, fixed amount of CPU time (Time Quantum). If not done, it moves to the back of the line to wait for its next turn."
    };
    const algoNames = {
        fcfs: "FCFS",
        sjf: "SJF",
        srtf: "SRTF",
        priority_np: "Priority (NP)",
        priority_p: "Priority (P)",
        rr: "Round Robin"
    };
    updateAlgoInfo(algorithmSelect.value);

    algorithmSelect.addEventListener('change', handleAlgorithmChange);
    addProcessBtn.addEventListener('click', handleAddProcess);
    resetBtn.addEventListener('click', handleReset);
    calculateBtn.addEventListener('click', handleCalculate);
    // printBtn.addEventListener('click', () => window.print());
    processTableBody.addEventListener('click', handleTableActions);
    saveEditBtn.addEventListener('click', handleSaveChanges);

    [arrivalTimeInput, burstTimeInput, priorityInput, timeQuantumInput, editArrivalTimeInput, editBurstTimeInput, editPriorityInput]
        .forEach(i => { if(i) i.addEventListener('input', () => validateNumericInput(i)); });

    function initializePopovers() {
        const list = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
        list.map(el => new bootstrap.Popover(el, { trigger: 'hover' }));
    }
    function handleAlgorithmChange() {
        const sel = algorithmSelect.value;
        document.getElementById('time-quantum-input').style.display = sel === 'rr' ? 'block' : 'none';
        document.getElementById('priority-input').style.display = sel.includes('priority') ? 'block' : 'none';
        updateAlgoInfo(sel);
    }
    function validateNumericInput(input) {
        if (!input) return true;
        input.value = input.value.replace(/[^0-9]/g, '');
        const v = parseInt(input.value, 10), min = parseInt(input.min, 10);
        if (input.value === '' || isNaN(v) || v < min) { input.classList.add('is-invalid'); return false; }
        input.classList.remove('is-invalid'); return true;
    }
    function updateAlgoInfo(sel) {
        const desc = algoDescriptions[sel] || "Select an algorithm to see its description.";
        algoSelectInfo.setAttribute('data-bs-content', desc);
        const pop = bootstrap.Popover.getInstance(algoSelectInfo);
        if (pop) pop.dispose();
        new bootstrap.Popover(algoSelectInfo, { trigger: 'hover' });
    }

    function handleAddProcess() {
        if (processIdInput.value.trim() === '') {
            processIdInput.classList.add('is-invalid');
            Swal.fire('Invalid Input', 'Process ID cannot be empty.', 'error'); return;
        }
        processIdInput.classList.remove('is-invalid');
        const okA = validateNumericInput(arrivalTimeInput);
        const okB = validateNumericInput(burstTimeInput);
        let okP = true;
        if (document.getElementById('priority-input').style.display !== 'none') okP = validateNumericInput(priorityInput);
        if (!okA || !okB || !okP) { Swal.fire('Invalid Input','Please correct the highlighted numeric fields.','error'); return; }

        const baseId = processIdInput.value.trim().replace(/\s/g, '');
        let finalId;
        if (processNameCounts[baseId] === undefined) { processNameCounts[baseId] = 1; finalId = baseId; }
        else {
            if (processNameCounts[baseId] === 1) {
                const first = processes.find(p => p.id === baseId);
                if (first) first.id = `${baseId}1`;
            }
            processNameCounts[baseId]++; finalId = `${baseId}${processNameCounts[baseId]}`;
        }

        const colors = ['#0d6efd','#6610f2','#d63384','#dc3545','#fd7e14','#ffc107','#198754','#20c997','#0dcaf0','#6f42c1'];
        const p = {
            internalId: Date.now() + Math.random(),
            id: finalId,
            baseId,
            arrivalTime: parseInt(arrivalTimeInput.value,10),
            burstTime: parseInt(burstTimeInput.value,10),
            priority: document.getElementById('priority-input').style.display !== 'none' ? parseInt(priorityInput.value,10) : null,
            remainingTime: parseInt(burstTimeInput.value,10),
            color: colors[processes.length % colors.length]
        };
        processes.push(p);
        updateProcessTable();

        [processIdInput, arrivalTimeInput, burstTimeInput, priorityInput].forEach(i => { if(i){ i.value=''; i.classList.remove('is-invalid'); }});
        Swal.mixin({ toast:true, position:'top-end', showConfirmButton:false, timer:2000, timerProgressBar:true })
            .fire({ icon:'success', title:`Process "${p.id}" added!` });
    }

    function updateProcessTable() {
        processTableBody.innerHTML = '';
        if (!processes.length) {
            processTableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No processes added yet.</td></tr>`;
            return;
        }
        processes.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${p.id}</td><td>${p.arrivalTime}</td><td>${p.burstTime}</td><td>${p.priority===null?'N/A':p.priority}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary btn-edit" data-internal-id="${p.internalId}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
                <button class="btn btn-sm btn-outline-danger btn-delete" data-internal-id="${p.internalId}" title="Delete"><i class="bi bi-trash-fill"></i></button>
            </td>`;
            processTableBody.appendChild(tr);
        });
    }
    updateProcessTable();

    function handleReset() {
        Swal.fire({ title:'Are you sure?', text:'This will clear everything!', icon:'warning',
            showCancelButton:true, confirmButtonColor:'#3085d6', cancelButtonColor:'#d33', confirmButtonText:'Yes, reset it!'
        }).then(r => {
            if (r.isConfirmed) {
                processes = []; Object.keys(processNameCounts).forEach(k => delete processNameCounts[k]);
                updateProcessTable(); resultsContainer.style.display = 'none';
                Swal.fire('Reset!','Everything has been cleared.','success');
            }
        });
    }

    function displayResults(result, algoKey) {
        resultsContainer.style.display = 'block';
        algoTitle.textContent = ({"fcfs":"FCFS","sjf":"SJF","srtf":"SRTF","priority_np":"Priority (NP)","priority_p":"Priority (P)","rr":"Round Robin"}[algoKey]) || '';
        drawGanttChart(result.ganttLog);
        avgTurnaroundTimeEl.textContent = result.avgTurnaroundTime.toFixed(2);
        avgWaitingTimeEl.textContent = result.avgWaitingTime.toFixed(2);

        resultsTableBody.innerHTML = '';
        result.completedProcesses
            .sort((a,b) => {
                const aNum = parseInt((a.id.match(/\d+$/) || [0])[0], 10);
                const bNum = parseInt((b.id.match(/\d+$/) || [0])[0], 10);
                const aBase = a.id.replace(/\d+$/,''); const bBase = b.id.replace(/\d+$/,'');
                if (aBase !== bBase) return aBase.localeCompare(bBase);
                return aNum - bNum;
            })
            .forEach(p => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${p.id}</td><td>${p.arrivalTime}</td><td>${p.burstTime}</td><td>${p.completionTime}</td><td>${p.turnaroundTime}</td><td>${p.waitingTime}</td>`;
                resultsTableBody.appendChild(tr);
            });

        if (window.innerWidth < 992) resultsContainer.scrollIntoView({ behavior: 'smooth' });
    }

    // ---- UPDATED: pixel-accurate Gantt with 80px fixed Idle visual width for scrolling/printing ----
    function drawGanttChart(ganttLog) {
        ganttChart.innerHTML = '';
        ganttLabels.innerHTML = '';

        if (!ganttLog.length) return;

        const FIXED_IDLE_PX = 80; // << requested size
        const totalTime = ganttLog[ganttLog.length - 1].end;

        // Base width from container
        // Ginamit ang clientWidth ng parent container. Sa normal view, 
        // ito ang magde-determine ng scrollable width. Sa print view, 
        // ito ang magiging width ng print area, na magco-compress ng chart para magkasya.
        const baseWidth = ganttChart.parentElement.clientWidth; 

        // Compute proportional idle width (px) and the extra pixels to add
        const firstSeg = ganttLog[0];
        const idleDuration = (firstSeg && !firstSeg.process) ? (firstSeg.end - firstSeg.start) : 0;
        const propIdlePx = idleDuration > 0 ? (idleDuration / totalTime) * baseWidth : 0;
        const extraPx = Math.max(0, FIXED_IDLE_PX - propIdlePx);

        // Grow the chart’s working width so later blocks don’t compress
        const workingWidth = baseWidth + extraPx;
        ganttChart.style.width = workingWidth + 'px';
        ganttLabels.style.width = workingWidth + 'px'; 

        // Helper: time -> x(px). Everything after t>0 is shifted by extraPx
        const timeToX = (t) => (t / totalTime) * baseWidth + (t > 0 ? extraPx : 0);

        // Draw blocks as absolutely positioned rectangles in px
        for (let i=0;i<ganttLog.length;i++){
            const seg = ganttLog[i];
            const startX = timeToX(seg.start);
            const endX   = timeToX(seg.end);
            const width  = Math.max(0, endX - startX);

            const block = document.createElement('div');
            block.className = 'gantt-block' + (!seg.process ? ' is-idle' : '');
            block.style.left = startX + 'px';
            block.style.width = width + 'px';
            block.style.backgroundColor = seg.process ? seg.process.color : '#6c757d';
            block.textContent = seg.process ? seg.process.id : '';
            block.title = (seg.process ? `Process ${seg.process.id}` : 'Idle') + ` (${seg.start} to ${seg.end})`;
            ganttChart.appendChild(block);
        }

        // Ruler grid (ticks at exact boundaries)
        const grid = document.createElement('div');
        grid.className = 'gantt-grid';
        ganttChart.appendChild(grid);

        const timeSet = new Set([0]);
        ganttLog.forEach(s => { timeSet.add(s.start); timeSet.add(s.end); });
        const times = Array.from(timeSet).sort((a,b)=>a-b);

        for (let i=0;i<times.length;i++){
            const t = times[i];
            const x = timeToX(t);

            const tick = document.createElement('div');
            tick.className = 'gantt-tick';
            tick.style.left = x + 'px';
            grid.appendChild(tick);

            const label = document.createElement('div');
            label.className = 'gantt-label';
            label.style.left = x + 'px';
            label.textContent = t;
            label.dataset.time = String(t);
            ganttLabels.appendChild(label);
        }

        // simple two-row anti-overlap (kept from previous)
        requestAnimationFrame(() => {
            const els = Array.from(ganttLabels.querySelectorAll('.gantt-label'))
                .sort((a,b)=>parseFloat(a.dataset.time)-parseFloat(b.dataset.time));
            const rows = 2, minSpacing = 16;
            const lastX = new Array(rows).fill(-1e9);
            const baseDown = 0, step = 14; // baseline already bottom:0

            for (let i=0;i<els.length;i++){
                const el = els[i], x = el.offsetLeft;
                let row = 0;
                for (let r=0;r<rows;r++){
                    if (x - lastX[r] >= minSpacing) { row = r; break; }
                    if (r === rows-1) row = r;
                }
                lastX[row] = x;
                el.style.bottom = (row*step) + 'px';
            }
        });
    }

    function calculateMetrics(done) {
        if (!done.length) return { avgTurnaroundTime: 0, avgWaitingTime: 0 };
        let ttat=0, twt=0;
        for (let i=0;i<done.length;i++){
            const p = done[i];
            p.turnaroundTime = p.completionTime - p.arrivalTime;
            p.waitingTime = p.turnaroundTime - p.burstTime;
            ttat += p.turnaroundTime; twt += p.waitingTime;
        }
        return { avgTurnaroundTime: ttat/done.length, avgWaitingTime: twt/done.length };
    }

    function handleCalculate() {
        if (!processes.length) { Swal.fire('No Processes Added','You must add at least one process to the list before calculating.','warning'); return; }
        if (algorithmSelect.value === 'rr' && !validateNumericInput(timeQuantumInput)) {
            Swal.fire('Invalid Time Quantum','Please provide a valid Time Quantum (a number greater than 0).','error'); return;
        }
        const sim = JSON.parse(JSON.stringify(processes));
        const key = algorithmSelect.value;
        const tq = parseInt(timeQuantumInput.value, 10);
        let result;
        try {
            switch (key) {
                case 'fcfs': result = fcfs(sim); break;
                case 'sjf': result = sjf(sim); break;
                case 'srtf': result = srtf(sim); break;
                case 'priority_np': result = priority_np(sim); break;
                case 'priority_p': result = priority_p(sim); break;
                case 'rr': result = rr(sim, tq); break;
                default: return;
            }
            displayResults(result, key);
        } catch(e){
            console.error(e);
            Swal.fire('Calculation Error','An unexpected error or infinite loop was detected. Please check your inputs.','error');
        }
    }

    function handleTableActions(e) {
        const btn = e.target.closest('button'); if (!btn) return;
        const id = parseFloat(btn.dataset.internalId);
        if (btn.classList.contains('btn-edit')) {
            const p = processes.find(x => x.internalId === id); if (!p) return;
            editProcessIdStorage.value = id;
            editProcessModalEl.querySelector('.modal-title').textContent = `Edit Process: ${p.id}`;
            editArrivalTimeInput.value = p.arrivalTime;
            editBurstTimeInput.value = p.burstTime;
            if (p.priority !== null) { editPriorityContainer.style.display='block'; editPriorityInput.value=p.priority; }
            else { editPriorityContainer.style.display='none'; }
            editProcessModal.show();
        } else if (btn.classList.contains('btn-delete')) {
            const p = processes.find(x => x.internalId === id);
            Swal.fire({ title:`Delete Process "${p.id}"?`, text:"You won't be able to revert this!", icon:'warning', showCancelButton:true, confirmButtonColor:'#d33', confirmButtonText:'Yes, delete it!' })
            .then(r => { if (r.isConfirmed) { processes = processes.filter(x => x.internalId !== id); updateProcessTable(); Swal.fire('Deleted!','The process has been removed.','success'); }});
        }
    }

    function handleSaveChanges() {
        const id = parseFloat(editProcessIdStorage.value);
        const p = processes.find(x => x.internalId === id); if (!p) return;
        const okA = validateNumericInput(editArrivalTimeInput);
        const okB = validateNumericInput(editBurstTimeInput);
        let okP = true; if (editPriorityContainer.style.display!=='none') okP = validateNumericInput(editPriorityInput);
        if (!okA || !okB || !okP) return;

        p.arrivalTime = parseInt(editArrivalTimeInput.value,10);
        p.burstTime = parseInt(editBurstTimeInput.value,10);
        p.remainingTime = p.burstTime;
        if (editPriorityContainer.style.display!=='none') p.priority = parseInt(editPriorityInput.value,10);
        updateProcessTable(); editProcessModal.hide();
        Swal.mixin({ toast:true, position:'top-end', showConfirmButton:false, timer:2000, timerProgressBar:true }).fire({ icon:'success', title:`Process "${p.id}" updated!`});
    }

    // --- Algorithms (unchanged) ---
    function fcfs(procs){ let t=0; const log=[],done=[]; procs.sort((a,b)=>a.arrivalTime-b.arrivalTime).forEach(p=>{ if(t<p.arrivalTime){ log.push({process:null,start:t,end:p.arrivalTime}); t=p.arrivalTime;} const s=t; t+=p.burstTime; p.completionTime=t; log.push({process:p,start:s,end:t}); done.push(p);}); return {completedProcesses:done,ganttLog:log,...calculateMetrics(done)}; }
    function sjf(procs){ let t=0,g=0; const log=[],done=[]; let q=[...procs]; while(q.length){ if(++g>2000) throw new Error('Infinite Loop'); const ready=q.filter(p=>p.arrivalTime<=t); if(!ready.length){ const n=Math.min(...q.map(p=>p.arrivalTime)); if(t<n) log.push({process:null,start:t,end:n}); t=n; continue;} ready.sort((a,b)=>a.burstTime-b.burstTime); const cur=ready[0]; const s=t; t+=cur.burstTime; cur.completionTime=t; log.push({process:cur,start:s,end:t}); done.push(cur); q=q.filter(p=>p.internalId!==cur.internalId);} return {completedProcesses:done,ganttLog:log,...calculateMetrics(done)}; }
    function srtf(procs){ let t=0,g=0; const log=[]; let q=JSON.parse(JSON.stringify(procs)); const done=[]; while(q.length){ if(++g>10000) throw new Error('Infinite Loop'); const ready=q.filter(p=>p.arrivalTime<=t); if(!ready.length){ const n=Math.min(...q.map(p=>p.arrivalTime)); if(t<n) log.push({process:null,start:t,end:n}); t=n; continue;} ready.sort((a,b)=>a.remainingTime-b.remainingTime); const cur=ready[0]; const s=t; t++; cur.remainingTime--; if(log.length && log[log.length-1].process && log[log.length-1].process.internalId===cur.internalId && log[log.length-1].end===s){ log[log.length-1].end=t; } else { log.push({process:cur,start:s,end:t}); } if(cur.remainingTime===0){ const orig=procs.find(p=>p.internalId===cur.internalId); orig.completionTime=t; done.push(orig); q=q.filter(p=>p.internalId!==cur.internalId);} } return {completedProcesses:done,ganttLog:log,...calculateMetrics(done)}; }
    function priority_np(procs){ let t=0,g=0; const log=[],done=[]; let q=[...procs]; while(q.length){ if(++g>2000) throw new Error('Infinite Loop'); const ready=q.filter(p=>p.arrivalTime<=t); if(!ready.length){ const n=Math.min(...q.map(p=>p.arrivalTime)); if(t<n) log.push({process:null,start:t,end:n}); t=n; continue;} ready.sort((a,b)=>a.priority-b.priority); const cur=ready[0]; const s=t; t+=cur.burstTime; cur.completionTime=t; log.push({process:cur,start:s,end:t}); done.push(cur); q=q.filter(p=>p.internalId!==cur.internalId);} return {completedProcesses:done,ganttLog:log,...calculateMetrics(done)}; }
    function priority_p(procs){ let t=0,g=0; const log=[]; let q=JSON.parse(JSON.stringify(procs)); const done=[]; while(q.length){ if(++g>10000) throw new Error('Infinite Loop'); const ready=q.filter(p=>p.arrivalTime<=t); if(!ready.length){ const n=Math.min(...q.map(p=>p.arrivalTime)); if(t<n) log.push({process:null,start:t,end:n}); t=n; continue;} ready.sort((a,b)=>a.priority-b.priority); const cur=ready[0]; const s=t; t++; cur.remainingTime--; if(log.length && log[log.length-1].process && log[log.length-1].process.internalId===cur.internalId && log[log.length-1].end===s){ log[log.length-1].end=t; } else { log.push({process:cur,start:s,end:t}); } if(cur.remainingTime===0){ const orig=procs.find(p=>p.internalId===cur.internalId); orig.completionTime=t; done.push(orig); q=q.filter(p=>p.internalId!==cur.internalId);} } return {completedProcesses:done,ganttLog:log,...calculateMetrics(done)}; }
    function rr(procs,tq){ let t=0,g=0; const log=[],done=[]; let rem=[...procs.map(p=>({...p}))]; const rq=[]; let i=0; rem.sort((a,b)=>a.arrivalTime-b.arrivalTime); while(rem.length||rq.length){ if(++g>10000) throw new Error('Infinite Loop'); while(i<rem.length && rem[i].arrivalTime<=t){ rq.push(rem[i]); i++; } if(!rq.length){ if(i<rem.length){ const n=rem[i].arrivalTime; if(t<n) log.push({process:null,start:t,end:n}); t=n; } continue;} const cur=rq.shift(); const s=t; const run=Math.min(tq,cur.remainingTime); t+=run; cur.remainingTime-=run; if(log.length && log[log.length-1].process && log[log.length-1].process.internalId===cur.internalId && log[log.length-1].end===s){ log[log.length-1].end=t; } else { log.push({process:cur,start:s,end:t}); } while(i<rem.length && rem[i].arrivalTime<=t){ rq.push(rem[i]); i++; } if(cur.remainingTime>0){ rq.push(cur);} else { const orig=procs.find(p=>p.internalId===cur.internalId); if(orig){ orig.completionTime=t; done.push(orig);} rem=rem.filter(p=>p.internalId!==cur.internalId);} } const filtered=procs.filter(p=>p.completionTime!==undefined); return {completedProcesses:filtered,ganttLog:log,...calculateMetrics(filtered)}; }
});