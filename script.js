
const KEY = "carepoint_patient_records";

let patients = JSON.parse(localStorage.getItem(KEY) || "[]");

const $ = id => document.getElementById(id);

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c]));

let toastTimer;

function notify(msg) {
    $("toast").textContent = msg;
    $("toast").classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        $("toast").classList.remove("show");
    }, 2400);
}

function save() {
    localStorage.setItem(KEY, JSON.stringify(patients));
    render();
}

function go(view) {
    document.querySelectorAll(".view").forEach(x => {
        x.classList.toggle("active", x.id === view);
    });

    document.querySelectorAll(".nav").forEach(x => {
        x.classList.toggle("active", x.dataset.view === view);
    });

    $("heading").textContent = ({
        dashboard: "Dashboard",
        patients: "Patients",
        register: "Register Patient",
        reports: "Reports"
    })[view];
}

function initials(n) {
    return n.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(x => x[0].toUpperCase())
        .join("");
}

function row(p) {
    return `
        <tr>
            <td><b>#${esc(p.id)}</b></td>
            <td><strong>${esc(p.name)}</strong></td>
            <td>${p.age}</td>
            <td>${esc(p.diagnosis)}</td>
            <td>${esc(p.doctor)}</td>
            <td>
                <span class="status ${p.status}">
                    ${p.status}
                </span>
            </td>
            <td>
                <button class="mini"
                    data-action="view"
                    data-id="${esc(p.id)}">
                    View
                </button>

                <button class="mini"
                    data-action="edit"
                    data-id="${esc(p.id)}">
                    Edit
                </button>
            </td>
        </tr>
    `;
}

function renderTable() {
    let q = $("search").value.toLowerCase();
    let f = $("filter").value;
    let s = $("sort").value;

    let list = patients.filter(p =>
        [p.id, p.name, p.doctor, p.diagnosis, p.phone]
            .some(v => String(v).toLowerCase().includes(q))
        &&
        (f === "all" || p.status === f)
    );

    let sorts = {
        newest: (a, b) => b.created - a.created,
        id: (a, b) => +a.id - +b.id,
        name: (a, b) => a.name.localeCompare(b.name),
        ageup: (a, b) => a.age - b.age,
        agedown: (a, b) => b.age - a.age
    };

    list.sort(sorts[s]);

    $("patient-table").innerHTML = list.length
        ? `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Patient</th>
                        <th>Age</th>
                        <th>Diagnosis</th>
                        <th>Doctor</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    ${list.map(row).join("")}
                </tbody>
            </table>
        `
        : `
            <div class="empty">
                No matching patient records found.
            </div>
        `;
}

function render() {
    let a = patients.filter(p => p.status === "admitted").length;
    let d = patients.length - a;

    let doc = new Set(
        patients.map(p => p.doctor.toLowerCase())
    ).size;

    $("total").textContent = $("rtotal").textContent = patients.length;
    $("admitted").textContent = $("radmitted").textContent = a;
    $("discharged").textContent = $("rdischarged").textContent = d;
    $("doctors").textContent = doc;

    let recent = [...patients]
        .sort((x, y) => y.created - x.created)
        .slice(0, 5);

    $("recent").innerHTML = recent.length
        ? `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${recent.map(p => `
                        <tr>
                            <td>#${esc(p.id)}</td>
                            <td><strong>${esc(p.name)}</strong></td>
                            <td>${esc(p.doctor)}</td>
                            <td>
                                <span class="status ${p.status}">
                                    ${p.status}
                                </span>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `
        : `
            <div class="empty">
                No patients yet. Use Register Patient to add a record.
            </div>
        `;

    renderTable();

    let total = patients.length || 1;

    $("chart").innerHTML = [
        ["Admitted", a, ""],
        ["Discharged", d, "gold"]
    ].map(([n, v, c]) => `
        <div class="barrow">
            <div class="barlabel">
                <span>${n}</span>
                <b>${v} (${Math.round(v / total * 100)}%)</b>
            </div>

            <div class="track">
                <div class="fill ${c}"
                    style="width:${v / total * 100}%">
                </div>
            </div>
        </div>
    `).join("");

    let m = {};

    patients.forEach(p => {
        m[p.doctor] = (m[p.doctor] || 0) + 1;
    });

    $("doctor-report").innerHTML = Object.keys(m).length
        ? Object.entries(m)
            .sort((x, y) => y[1] - x[1])
            .map(([n, v]) => `
                <div class="doctorline">
                    <span>${esc(n)}</span>
                    <b>${v} patient(s)</b>
                </div>
            `).join("")
        : `
            <div class="empty">
                No doctor data yet.
            </div>
        `;
}

function reset() {
    $("patient-form").reset();

    $("editing").value = "";
    $("pid").disabled = false;

    $("form-title").textContent = "Register new patient";
    $("save").textContent = "Save patient record";
}

function register() {
    reset();
    go("register");
}

function edit(id) {
    let p = patients.find(x => String(x.id) === String(id));

    if (!p) return;

    go("register");

    $("editing").value = p.id;
    $("pid").value = p.id;
    $("pid").disabled = true;

    $("name").value = p.name;
    $("age").value = p.age;
    $("gender").value = p.gender;
    $("phone").value = p.phone;
    $("diagnosis").value = p.diagnosis;
    $("doctor").value = p.doctor;
    $("status").value = p.status;

    $("form-title").textContent = "Update patient record";
    $("save").textContent = "Update patient record";
}

function details(id) {
    let p = patients.find(x => String(x.id) === String(id));

    if (!p) return;

    let choice = prompt(`
Patient: ${p.name}
ID: ${p.id}
Age: ${p.age}
Gender: ${p.gender}
Phone: ${p.phone}
Diagnosis: ${p.diagnosis}
Doctor: ${p.doctor}
Status: ${p.status}

Type E to edit${p.status === "admitted" ? " or D to discharge" : ""}.
Cancel to close.
    `);

    if (choice?.toLowerCase() === "e") {
        edit(id);
    }

    if (choice?.toLowerCase() === "d") {
        discharge(id);
    }
}

function discharge(id) {
    let p = patients.find(x => String(x.id) === String(id));

    if (!p || p.status === "discharged") {
        return notify("Patient is already discharged.");
    }

    if (confirm(`Discharge ${p.name}? The record will be retained.`)) {
        p.status = "discharged";

        save();

        notify("Patient discharged successfully.");
    }
}

$("patient-form").addEventListener("submit", e => {
    e.preventDefault();

    let editing = $("editing").value;

    let p = {
        id: $("pid").value.trim(),
        name: $("name").value.trim(),
        age: Number($("age").value),
        gender: $("gender").value,
        phone: $("phone").value.trim(),
        diagnosis: $("diagnosis").value.trim(),
        doctor: $("doctor").value.trim(),
        status: $("status").value
    };

    if (
        Object.values(p).some(v => v === "") ||
        !Number.isInteger(p.age) ||
        p.age < 0 ||
        p.age > 130
    ) {
        return notify("Please enter valid details in every field.");
    }

    if (
        patients.some(x =>
            String(x.id) === p.id &&
            String(x.id) !== String(editing)
        )
    ) {
        return notify("Patient ID already exists.");
    }

    if (editing) {
        let i = patients.findIndex(
            x => String(x.id) === String(editing)
        );

        patients[i] = {
            ...patients[i],
            ...p
        };

        notify("Patient record updated.");
    } else {
        patients.push({
            ...p,
            created: Date.now()
        });

        notify("Patient registered.");
    }

    save();
    reset();
    go("patients");
});

document.addEventListener("click", e => {
    let n = e.target.closest("[data-view]");

    if (n) {
        return go(n.dataset.view);
    }

    let g = e.target.closest("[data-go]");

    if (g) {
        g.dataset.go === "register"
            ? register()
            : go(g.dataset.go);

        return;
    }

    let a = e.target.closest("[data-action]");

    if (a) {
        if (a.dataset.action === "view") {
            details(a.dataset.id);
        }

        if (a.dataset.action === "edit") {
            edit(a.dataset.id);
        }
    }
});

$("quick-add").onclick = register;

$("cancel").onclick = () => {
    reset();
    go("patients");
};

["search", "filter", "sort"].forEach(id => {
    $(id).addEventListener(
        id === "search" ? "input" : "change",
        renderTable
    );
});

$("csv").onclick = () => {
    if (!patients.length) {
        return notify("No records to export.");
    }

    let keys = [
        "id",
        "name",
        "age",
        "gender",
        "phone",
        "diagnosis",
        "doctor",
        "status"
    ];

    let csv = [
        keys.join(","),

        ...patients.map(p =>
            keys.map(k =>
                `"${String(p[k]).replace(/"/g, '""')}"`
            ).join(",")
        )
    ].join("\n");

    let url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv" })
    );

    let a = document.createElement("a");

    a.href = url;
    a.download = "hospital-patient-report.csv";
    a.click();

    URL.revokeObjectURL(url);

    notify("CSV exported.");
};

render();
