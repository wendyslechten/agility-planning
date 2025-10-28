
let people = JSON.parse(localStorage.getItem("people")) || [];

const personList = document.getElementById("person-list");

function savePeople() {
  localStorage.setItem("people", JSON.stringify(people));
}

function renderPeople() {
  personList.innerHTML = "";
  people.forEach((person, pIndex) => {
    const div = document.createElement("div");
    div.innerHTML = `<strong>${person.name}</strong>`;

    const deleteBtn = document.createElement("span");
    deleteBtn.textContent = " 🗑️";
    deleteBtn.classList.add("edit-btn");
    deleteBtn.onclick = () => {
      const confirmDelete = confirm(`Wil je ${person.name} echt verwijderen inclusief alle honden?`);
      if (!confirmDelete) return;
      people.splice(pIndex, 1);
      savePeople();
      renderPeople();
    };
    div.appendChild(deleteBtn);

    person.dogs.forEach((dog, dIndex) => {
      const dogDiv = document.createElement("div");
      dogDiv.classList.add("draggable");
      dogDiv.setAttribute("draggable", "true");
      dogDiv.dataset.person = person.name;
      dogDiv.dataset.dog = dog.name;
      dogDiv.textContent = `${dog.name} (${dog.height}, Graad ${dog.grade})`;
      const editBtn = document.createElement("span");
      editBtn.textContent = " ✎";
      editBtn.classList.add("edit-btn");
      editBtn.onclick = () => editDog(pIndex, dIndex);
      dogDiv.appendChild(editBtn);
      div.appendChild(dogDiv);
    });
    personList.appendChild(div);
  });
  markScheduledDogs();
}

function markScheduledDogs() {
  const scheduled = new Set();
  document.querySelectorAll(".slot .draggable").forEach(el => {
    scheduled.add(el.textContent.trim());
  });
  document.querySelectorAll("#person-list .draggable").forEach(el => {
    if (scheduled.has(el.textContent.trim())) {
      el.classList.add("scheduled");
    } else {
      el.classList.remove("scheduled");
    }
  });
}

function editDog(pIndex, dIndex) {
  const dog = people[pIndex].dogs[dIndex];
  document.getElementById("person-name").value = people[pIndex].name;
  document.getElementById("dog-name").value = dog.name;
  document.getElementById("dog-height").value = dog.height;
  document.getElementById("dog-grade").value = dog.grade;
  people[pIndex].dogs.splice(dIndex, 1);
  if (people[pIndex].dogs.length === 0) people.splice(pIndex, 1);
  savePeople();
  renderPeople();
}

document.getElementById("add-form").addEventListener("submit", function(e) {
  e.preventDefault();
  const name = document.getElementById("person-name").value.trim();
  const dogName = document.getElementById("dog-name").value.trim();
  const height = document.getElementById("dog-height").value;
  const grade = parseInt(document.getElementById("dog-grade").value);
  if (!name || !dogName || isNaN(grade)) return;
  let person = people.find(p => p.name === name);
  if (!person) {
    person = { name: name, dogs: [] };
    people.push(person);
  }
  person.dogs.push({ name: dogName, height: height, grade: grade });
  savePeople();
  renderPeople();
  this.reset();
});

const slots = document.querySelectorAll(".slot");
slots.forEach(slot => {
  slot.addEventListener("dragover", e => {
    e.preventDefault();
    slot.classList.add("drag-over");
  });
  slot.addEventListener("dragleave", () => {
    slot.classList.remove("drag-over");
  });
  slot.addEventListener("drop", e => {
    e.preventDefault();
    slot.classList.remove("drag-over");
    const data = JSON.parse(e.dataTransfer.getData("text/plain"));
    const time = slot.dataset.time;
    const dogName = data.dog.split(" (")[0];
    const person = data.person;

    const allScheduled = document.querySelectorAll(".slot .draggable");
    for (let el of allScheduled) {
      if (el.textContent.trim().startsWith(dogName)) {
        el.remove();
      }
    }

    const existing = document.querySelectorAll(`.slot[data-time="${time}"] .draggable[data-person="${person}"]`);
    if (existing.length > 0) {
      alert(`${person} heeft al een hond ingepland op dit uur.`);
      return;
    }

    const newDiv = document.createElement("div");
    newDiv.classList.add("draggable");
    newDiv.setAttribute("draggable", "true");
    newDiv.dataset.person = person;
    newDiv.textContent = data.dog;
    slot.appendChild(newDiv);
    markScheduledDogs();
  });
});

document.addEventListener("dragstart", e => {
  if (e.target.classList.contains("draggable")) {
    e.dataTransfer.setData("text/plain", JSON.stringify({
      person: e.target.dataset.person,
      dog: e.target.textContent
    }));
  }
});

document.getElementById("auto-schedule").addEventListener("click", () => {
  let allDogs = [];
  people.forEach(person => {
    person.dogs.forEach(dog => {
      allDogs.push({ person: person.name, dog: dog });
    });
  });
  allDogs.sort((a, b) => {
    if (a.dog.height === b.dog.height) return a.dog.grade - b.dog.grade;
    return a.dog.height.localeCompare(b.dog.height);
  });
  const slots = document.querySelectorAll(".slot");
  slots.forEach(slot => slot.innerHTML = "");
  let index = 0;
  slots.forEach(slot => {
    const time = slot.dataset.time;
    const groupSize = 2;
    for (let i = 0; i < groupSize && index < allDogs.length; i++) {
      const dogData = allDogs[index];
      const dogName = dogData.dog.name;
      const person = dogData.person;
      const alreadyDog = document.querySelectorAll(".slot .draggable");
      let dogScheduled = false;
      alreadyDog.forEach(el => {
        if (el.textContent.trim().startsWith(dogName)) dogScheduled = true;
      });
      const existing = document.querySelectorAll(`.slot[data-time="${time}"] .draggable[data-person="${person}"]`);
      if (!dogScheduled && existing.length === 0) {
        const newDiv = document.createElement("div");
        newDiv.classList.add("draggable");
        newDiv.setAttribute("draggable", "true");
        newDiv.dataset.person = person;
        newDiv.textContent = `${dogName} (${dogData.dog.height}, Graad ${dogData.dog.grade})`;
        slot.appendChild(newDiv);
        index++;
      }
    }
  });
  markScheduledDogs();
});

renderPeople();
