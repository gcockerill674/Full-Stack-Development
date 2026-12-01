const people = {
    student: {
        endpoint: 'http://localhost:3200/api/students',
        table: '#student-table',
    },
    faculty: {
        endpoint: 'http://localhost:3201/api/faculty',
        table: '#faculty-table',
    },
};

async function requestData(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed with status ${response.status}.`);
    }
    return response.json();
}

function createRow(type, person) {
    const row = document.createElement('tr');
    row.id = `${type}-row-${person.ID}`;

    for (const value of [person['first-name'], person['last-name'], person.email]) {
        const cell = document.createElement('td');
        cell.textContent = value || '';
        row.appendChild(cell);
    }

    const updateCell = document.createElement('td');
    const updateButton = document.createElement('button');
    updateButton.type = 'button';
    updateButton.className = 'edit-button';
    updateButton.textContent = 'Edit';
    updateButton.addEventListener('click', () => updateData(type, person.ID, row));
    updateCell.appendChild(updateButton);
    row.appendChild(updateCell);

    const deleteCell = document.createElement('td');
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteData(type, person.ID, row));
    deleteCell.appendChild(deleteButton);
    row.appendChild(deleteCell);

    return row;
}

async function loadData() {
    try {
        const data = await Promise.all(
            Object.entries(people).map(async ([type, config]) => {
                const records = await requestData(config.endpoint);
                return [type, records];
            })
        );

        for (const [type, records] of data) {
            const tbody = document.querySelector(people[type].table);
            tbody.replaceChildren(...records.map((person) => createRow(type, person)));
        }
    } catch (error) {
        console.error('Unable to load registration data:', error);
        alert(`Unable to load registration data: ${error.message}`);
    }
}

async function updateData(type, id, row) {
    const firstName = prompt('First name:', row.cells[0].textContent);
    if (firstName === null) return;

    const lastName = prompt('Last name:', row.cells[1].textContent);
    if (lastName === null) return;

    const email = prompt('Email:', row.cells[2].textContent);
    if (email === null) return;

    const updatedPerson = {
        'first-name': firstName,
        'last-name': lastName,
        email,
    };

    try {
        const savedPerson = await requestData(`${people[type].endpoint}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedPerson),
        });
        row.cells[0].textContent = savedPerson['first-name'];
        row.cells[1].textContent = savedPerson['last-name'];
        row.cells[2].textContent = savedPerson.email || '';
    } catch (error) {
        console.error(`Unable to update ${type}:`, error);
        alert(`Unable to update ${type}: ${error.message}`);
    }
}

async function deleteData(type, id, row) {
    if (!confirm('Delete this person? This cannot be undone.')) return;

    try {
        await requestData(`${people[type].endpoint}/${id}`, { method: 'DELETE' });
        row.remove();
    } catch (error) {
        console.error(`Unable to delete ${type}:`, error);
        alert(`Unable to delete ${type}: ${error.message}`);
    }
}

document.addEventListener('DOMContentLoaded', loadData);
