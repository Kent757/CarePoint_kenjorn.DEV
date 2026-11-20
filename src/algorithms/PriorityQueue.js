class PriorityQueue {
  constructor() {
    this.heap = [];
  }

  // Check if patient A has higher priority than patient B.
  // Lower priority number = higher priority.
  // If tied, the earlier arrival comes first.
  hasHigherPriority(a, b) {
    if (a.priority !== b.priority) {
      return a.priority < b.priority;
    }

    return a.createdAt < b.createdAt;
  }

  // Swap two patients in the heap.
  swap(i, j) {
    [this.heap[i], this.heap[j]] = [
      this.heap[j],
      this.heap[i]
    ];
  }

  // Add a patient to the priority queue.
  insert(patient) {
    this.heap.push(patient);
    this.heapifyUp(this.heap.length - 1);
  }

  // Restore heap order after inserting.
  heapifyUp(index) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);

      if (
        !this.hasHigherPriority(
          this.heap[index],
          this.heap[parentIndex]
        )
      ) {
        break;
      }

      this.swap(index, parentIndex);
      index = parentIndex;
    }
  }

  // Return the next patient without removing them.
  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  // Remove and return the highest-priority patient.
  extractMin() {
    if (this.heap.length === 0) {
      return null;
    }

    if (this.heap.length === 1) {
      return this.heap.pop();
    }

    const highestPriorityPatient = this.heap[0];

    this.heap[0] = this.heap.pop();
    this.heapifyDown(0);

    return highestPriorityPatient;
  }

  // Restore heap order after removing the root.
  heapifyDown(index) {
    const size = this.heap.length;

    while (true) {
      let smallest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (
        left < size &&
        this.hasHigherPriority(
          this.heap[left],
          this.heap[smallest]
        )
      ) {
        smallest = left;
      }

      if (
        right < size &&
        this.hasHigherPriority(
          this.heap[right],
          this.heap[smallest]
        )
      ) {
        smallest = right;
      }

      if (smallest === index) {
        break;
      }

      this.swap(index, smallest);
      index = smallest;
    }
  }

  // Return the number of waiting patients.
  size() {
    return this.heap.length;
  }

  // Check if the queue is empty.
  isEmpty() {
    return this.heap.length === 0;
  }

  // Return a copy of the heap for display or debugging.
  getAll() {
    return [...this.heap];
  }
}

module.exports = PriorityQueue;