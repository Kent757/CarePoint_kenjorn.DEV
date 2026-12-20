const PriorityQueue = require("./src/algorithms/PriorityQueue");

const queue = new PriorityQueue();

queue.insert({ patientName: "Regular", priority: 4, createdAt: 4 });
queue.insert({ patientName: "Senior", priority: 2, createdAt: 2 });
queue.insert({ patientName: "Emergency", priority: 1, createdAt: 3 });
queue.insert({ patientName: "PWD", priority: 3, createdAt: 1 });

console.log("Waiting patients:", queue.size());

while (!queue.isEmpty()) {
  const patient = queue.extractMin();
  console.log(`${patient.patientName} - Priority ${patient.priority}`);
}
