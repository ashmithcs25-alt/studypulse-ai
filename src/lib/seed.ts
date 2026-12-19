import type { Note, NoteInput } from "@/types";
import { addDays, localDate } from "./dates";

const entries: NoteInput[] = [
  {
    title: "CPU Scheduling Algorithms", subject: "Operating Systems", difficulty: "Hard", status: "Revising", examDate: "",
    content: "CPU scheduling determines which ready process runs next. First Come First Served (FCFS) runs processes in arrival order and can suffer from the convoy effect when a long job blocks shorter ones. Shortest Remaining Time First is the preemptive version of Shortest Job First. Round Robin rotates through the ready queue with a fixed time quantum. A small quantum increases context-switch overhead, while a very large quantum behaves like FCFS. Priority scheduling may cause starvation, and aging reduces starvation by gradually raising a waiting process's priority. Turnaround time = completion time − arrival time. Waiting time = turnaround time − burst time. Response time = time of first run − arrival time.",
  },
  {
    title: "Trees & Graph Traversal", subject: "Data Structures", difficulty: "Medium", status: "To Study", examDate: "",
    content: "Breadth-first search explores vertices level by level using a queue. BFS gives shortest paths in a graph with unweighted edges. Depth-first search uses recursion or an explicit stack and can detect cycles by tracking active vertices. Traversal with an adjacency list takes O(V + E) time. Inorder traversal of a binary search tree visits keys in sorted order. Preorder visits root, left subtree, then right subtree. Postorder visits the root after both subtrees and is useful when deleting a tree. An undirected connected graph with V vertices and V − 1 edges is a tree.",
  },
  {
    title: "Boolean Algebra & K-Maps", subject: "Digital Logic Circuits", difficulty: "Medium", status: "Mastered", examDate: "",
    content: "De Morgan's laws swap AND and OR when complements move inside an expression. Karnaugh maps place adjacent cells in Gray code order so only one variable changes between neighbors. For a sum-of-products expression, group 1s in rectangles sized in powers of two. Cells may wrap across the edges. Choose the largest useful groups and include every required 1. Don't-care conditions may be treated as either 0 or 1 to simplify a group. In each group, variables that change are removed from the resulting product term.",
  },
  {
    title: "Normalization & Functional Dependencies", subject: "Database Systems", difficulty: "Hard", status: "To Study", examDate: "",
    content: "A functional dependency X → Y means equal X values imply equal Y values. A candidate key is a minimal set of attributes that determines every attribute in the relation. First normal form requires atomic values. Second normal form removes partial dependencies of non-prime attributes on candidate keys. Third normal form requires a superkey determinant or a prime dependent attribute for each nontrivial functional dependency. BCNF requires every nontrivial determinant to be a superkey. A lossless join reconstructs the original relation without spurious tuples.",
  },
  {
    title: "The TCP/IP Model", subject: "Computer Networks", difficulty: "Easy", status: "Revising", examDate: "",
    content: "The TCP/IP model separates application, transport, internet, and link responsibilities. TCP offers a reliable, ordered byte stream and uses SYN, SYN-ACK, and ACK to establish a connection. UDP sends datagrams without providing delivery or ordering guarantees. IP provides addressing and best-effort routing across networks. A subnet prefix identifies the network bits of an IP address. DNS resolves host names to records such as IPv4 addresses. HTTP commonly runs over TCP, while HTTP/3 uses QUIC over UDP.",
  },
  {
    title: "Proof Techniques & Induction", subject: "Discrete Mathematics", difficulty: "Easy", status: "Mastered", examDate: "",
    content: "A direct proof proceeds from assumptions to the desired conclusion. The contrapositive of P → Q is ¬Q → ¬P and is logically equivalent to the original implication. Proof by contradiction assumes the negation of the conclusion and derives a contradiction. Mathematical induction proves a base case, then uses the inductive hypothesis to establish the next case. Strong induction can use all established cases up to the current index. To disprove a universal statement, it is sufficient to find one counterexample.",
  },
];

export function seedNotes(): Note[] {
  const today = localDate();
  return entries.map((entry, index) => ({
    ...entry,
    id: `sample-${index + 1}`,
    examDate: addDays(today, [4, 8, 12, 10, 17, 22][index]),
    createdAt: addDays(today, -index - 1) + "T12:00:00.000Z",
    updatedAt: addDays(today, -index) + "T12:00:00.000Z",
  }));
}
