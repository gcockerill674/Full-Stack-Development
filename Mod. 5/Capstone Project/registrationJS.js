const studentLink = 'http://localhost:3200/api/students';
const facultyLink = 'http://localhost:3201/api/faculty';

async function retrieveData(link) {
    return fetch(link)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .catch(error => {
            console.error('Error fetching data:', error);
            throw error;
        });
}

async function populateTable(tableID) {
    const table = document.getElementById(tableID);
    let data;

    if (tableID === 'student-table') {
        data = await retrieveData(studentLink);
    } else if (tableID === 'faculty-table') {
        data = await retrieveData(facultyLink);
    }

    for (const item of data) {
        table.appendChild(createPersonRow(item, tableID));
    }
    updateRecordCount(tableID);
}

function createPersonRow(person, tableID) {
    const row = document.createElement('tr');
    for (const value of [
        person.ID,
        person['first-name'],
        person['last-name'],
        person.email || '',
    ]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
    }

    const updateCell = document.createElement('td');
    updateCell.appendChild(createButton('update', person.ID, tableID));
    row.appendChild(updateCell);

    const deleteCell = document.createElement('td');
    deleteCell.appendChild(createButton('delete', person.ID, tableID));
    row.appendChild(deleteCell);
    return row;
}

function updateRecordCount(tableID) {
    const countID = tableID === 'student-table' ? 'student-count' : 'faculty-count';
    const count = document.getElementById(tableID).rows.length;
    document.getElementById(countID).textContent =
        `${count} ${count === 1 ? 'record' : 'records'}`;
}

async function addItem(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const type = form.dataset.personType;
    const tableID = type === 'student' ? 'student-table' : 'faculty-table';
    const endpoint = type === 'student' ? studentLink : facultyLink;
    const formData = new FormData(form);
    const person = {
        'first-name': formData.get('first-name').trim(),
        'last-name': formData.get('last-name').trim(),
    };
    const email = formData.get('email').trim();
    if (email) {
        person.email = email;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(person),
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || `Request failed with status ${response.status}.`);
        }

        const savedPerson = await response.json();
        document.getElementById(tableID).appendChild(createPersonRow(savedPerson, tableID));
        updateRecordCount(tableID);
        form.reset();
    } catch (error) {
        console.error(`Unable to add ${type}:`, error);
        alert(`Unable to add ${type}: ${error.message}`);
    } finally {
        submitButton.disabled = false;
    }
}

async function searchItem(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const type = form.dataset.personType;
    const endpoint = type === 'student' ? studentLink : facultyLink;
    const result = form.querySelector('.search-result');
    const button = form.querySelector('button[type="submit"]');
    const id = form.elements.namedItem('id').value.trim();

    if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) {
        result.textContent = 'Enter a positive whole-number ID.';
        return;
    }

    button.disabled = true;
    result.textContent = '';
    try {
        const response = await fetch(`${endpoint}/${encodeURIComponent(id)}`);
        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || `Request failed with status ${response.status}.`);
        }

        const person = await response.json();
        const email = person.email ? `, ${person.email}` : '';
        result.textContent =
            `${type === 'student' ? 'Student' : 'Faculty'} found: ID ${person.ID}, ` +
            `${person['first-name']} ${person['last-name']}${email}`;
    } catch (error) {
        console.error(`Unable to find ${type}:`, error);
        result.textContent = `Unable to find ${type}: ${error.message}`;
    } finally {
        button.disabled = false;
    }
}

function createButton(type, id, tableID) {
    const button = document.createElement('button');
    button.textContent = type.charAt(0).toUpperCase() + type.slice(1);
    button.addEventListener('click', () => {
        if (type === 'update') {
            updateItem(id, tableID);
        } else if (type === 'delete') {
            deleteItem(id, tableID);
        }
    });
    return button;
}

async function load() {
    try {
        await Promise.all([
            populateTable('student-table'),
            populateTable('faculty-table'),
        ]);
    } catch (error) {
        console.error('Unable to load registration data:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.add-person-form').forEach(form => {
        form.addEventListener('submit', addItem);
    });
    document.querySelectorAll('.search-person-form').forEach(form => {
        form.addEventListener('submit', searchItem);
    });
    load();
});

async function updateItem(id, tableID) {
    const table = document.getElementById(tableID);
    if (!table || !['student-table', 'faculty-table'].includes(tableID)) {
        console.error(`Unable to find the table for registration ${id}.`);
        return;
    }

    const row = Array.from(table.rows)
        .find(candidate => candidate.cells[0].textContent.trim() === String(id));
    if (!row) {
        console.error(`Unable to find registration ${id} to update.`);
        return;
    }

    const endpoint = tableID === 'student-table' ? studentLink : facultyLink;
    const button = row.cells[row.cells.length - 2].querySelector('button');

    if (!button.dataset.editing) {
        const cells = [row.cells[1], row.cells[2], row.cells[3]];
        button.dataset.originalEmail = cells[2].textContent.trim();

        for (const [cell, name, type, required] of [
            [cells[0], 'first-name', 'text', true],
            [cells[1], 'last-name', 'text', true],
            [cells[2], 'email', 'email', false],
        ]) {
            const input = document.createElement('input');
            input.name = name;
            input.type = type;
            input.value = cell.textContent.trim();
            input.required = required;
            cell.replaceChildren(input);
        }

        button.dataset.editing = 'true';
        button.textContent = 'Save';
        return;
    }

    const firstNameInput = row.cells[1].querySelector('input');
    const lastNameInput = row.cells[2].querySelector('input');
    const emailInput = row.cells[3].querySelector('input');
    if (!firstNameInput.reportValidity() || !lastNameInput.reportValidity() ||
        !emailInput.reportValidity()) {
        return;
    }

    const updatedPerson = {
        'first-name': firstNameInput.value.trim(),
        'last-name': lastNameInput.value.trim(),
        email: emailInput.value.trim() || button.dataset.originalEmail,
    };

    button.disabled = true;
    try {
        const response = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedPerson),
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || `Request failed with status ${response.status}.`);
        }

        const savedPerson = await response.json();
        row.cells[1].textContent = savedPerson['first-name'];
        row.cells[2].textContent = savedPerson['last-name'];
        row.cells[3].textContent = savedPerson.email || '';
        button.textContent = 'Update';
        delete button.dataset.editing;
        delete button.dataset.originalEmail;
    } catch (error) {
        console.error('Unable to update registration:', error);
        alert(`Unable to update registration: ${error.message}`);
    } finally {
        button.disabled = false;
    }
}

async function deleteItem(id, tableID) {
    const table = document.getElementById(tableID);
    if (!table || !['student-table', 'faculty-table'].includes(tableID)) {
        console.error(`Unable to find the table for registration ${id}.`);
        return;
    }

    const row = Array.from(table.rows)
        .find(candidate => candidate.cells[0].textContent.trim() === String(id));
    if (!row) {
        console.error(`Unable to find registration ${id} to delete.`);
        return;
    }

    const type = tableID === 'student-table' ? 'student' : 'faculty';
    const endpoint = tableID === 'student-table'
        ? 'http://localhost:3200/api/students'
        : 'http://localhost:3201/api/faculty';
    if (!window.confirm(`Delete this ${type}? This cannot be undone.`)) {
        return;
    }

    const button = row.cells[row.cells.length - 1].querySelector('button');
    button.disabled = true;
    try {
        const response = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || `Request failed with status ${response.status}.`);
        }

        row.remove();
        updateRecordCount(tableID);
    } catch (error) {
        console.error(`Unable to delete ${type}:`, error);
        alert(`Unable to delete ${type}: ${error.message}`);
    } finally {
        button.disabled = false;
    }
}
