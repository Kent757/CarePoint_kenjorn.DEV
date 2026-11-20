const PriorityQueue = require("./algorithms/PriorityQueue");

const queue = new PriorityQueue();

queue.insert({
  patientName: "Patient Regular",
  priority: 4,
  createdAt: 4
});

queue.insert({
  patientName: "Patient Senior",
  priority: 2,
  createdAt: 2
});

queue.insert({
  patientName: "Patient Emergency",
  priority: 1,
  createdAt: 3
});

queue.insert({
  patientName: "Patient PWD",
  priority: 3,
  createdAt: 1
});

console.log("Waiting patients:", queue.size());

console.log("\nCalling patients by priority:");

while (!queue.isEmpty()) {
  const patient = queue.extractMin();
  console.log(
    `${patient.patientName} - Priority ${patient.priority}`
  );
}