# Graph Coloring Visualizer

An interactive, web-based educational visualizer for the **Greedy Graph Coloring Algorithm**. This project is built using HTML5 Canvas, CSS3, and pure Vanilla JavaScript without any external frameworks.

## 🎯 Project Overview

Graph coloring is a foundational concept in graph theory and computer science. The goal is to assign the minimum number of colors to the nodes of a graph such that no two adjacent nodes (nodes connected by an edge) share the same color. 

This visualization tool allows you to:
1. Interactively build custom graphs.
2. Run a step-by-step Greedy Graph Coloring algorithm.
3. Observe how nodes are checked, colors are selected, and conflicts are avoided.

## ✨ Core Features

* **Interactive Canvas**: Drag and drop nodes, click to add nodes, and dynamically string edges between them.
* **Algorithm Animation**: Step-by-step playback of the coloring process with a dynamic generator function.
* **Real-time Statistics**: Shows the current processing state and automatically calculates the chromatic number (colors used).
* **Speed Control**: Adjust the execution delay slider from 50ms up to 2000ms.
* **Modern aesthetic UI**: Designed with glassmorphism, responsive flexboxes, and a beautiful dark mode palette.

## 🧠 The Greedy Algorithm

The Greedy Graph Coloring Algorithm implemented here follows these steps:
1. Re-initialize all nodes to have no assigned color.
2. Iterate through each node in sequential order.
3. For the current node, check the colors of all its direct neighbors.
4. Assign the smallest available color identifier (starting from 0) that is **not** currently used by any neighbor.
5. Move to the next node and repeat until all nodes are colored completely.

*Note: While the greedy algorithm is extremely fast, it does not always guarantee finding the absolute optimal (minimum) chromatic number for all graph configurations—but it provides an excellent approximation and is fundamental taught in Algorithm courses.*

## ⚙️ How to Run

Because this project is built entirely with standard web technologies, it runs directly in any modern browser.

1. **Clone/Download** this repository.
2. Open the `index.html` file in your preferred web browser (Chrome, Firefox, Edge, Safari).
3. **No local server is strictly required**, but if you face any issues with local file execution rules, you can serve it via:
   ```bash
   npx serve .
   ```

## 🛠 Applications of Graph Coloring

* **Scheduling**: Assigning timeslots to exams or classes such that no two classes sharing students are scheduled at the same time.
* **Register Allocation**: Compilers use graph coloring to map a large number of variables onto a limited number of CPU registers.
* **Sudoku**: Solving a Sudoku puzzle is a variation of graph coloring over 81 nodes arrayed in a 9x9 grid with specific constraints.
* **Map Coloring**: Coloring geographical map regions perfectly such that no neighboring countries or states have the same color.
