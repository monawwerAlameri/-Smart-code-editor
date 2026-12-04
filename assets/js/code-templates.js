/**
 * Code Snippet Templates Library
 * Quick-insert categorized Python templates into the editor
 * Accessible via a floating button in the editor page
 */
(function () {
    'use strict';

    var TEMPLATES = {
        'Algorithms': [
            {
                name: 'Binary Search',
                desc: 'O(log n) search in sorted array',
                code: 'def binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n\n# Example\nresult = binary_search([1, 3, 5, 7, 9, 11], 7)\nprint(f"Found at index: {result}")'
            },
            {
                name: 'Bubble Sort',
                desc: 'Simple sorting algorithm O(n\u00b2)',
                code: 'def bubble_sort(arr):\n    n = len(arr)\n    for i in range(n):\n        swapped = False\n        for j in range(0, n - i - 1):\n            if arr[j] > arr[j + 1]:\n                arr[j], arr[j + 1] = arr[j + 1], arr[j]\n                swapped = True\n        if not swapped:\n            break\n    return arr\n\nprint(bubble_sort([64, 34, 25, 12, 22, 11, 90]))'
            },
            {
                name: 'Merge Sort',
                desc: 'Divide and conquer O(n log n)',
                code: 'def merge_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    mid = len(arr) // 2\n    left = merge_sort(arr[:mid])\n    right = merge_sort(arr[mid:])\n    return merge(left, right)\n\ndef merge(left, right):\n    result = []\n    i = j = 0\n    while i < len(left) and j < len(right):\n        if left[i] <= right[j]:\n            result.append(left[i])\n            i += 1\n        else:\n            result.append(right[j])\n            j += 1\n    result.extend(left[i:])\n    result.extend(right[j:])\n    return result\n\nprint(merge_sort([38, 27, 43, 3, 9, 82, 10]))'
            },
            {
                name: 'Quick Sort',
                desc: 'Efficient in-place sorting O(n log n)',
                code: 'def quick_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    middle = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quick_sort(left) + middle + quick_sort(right)\n\nprint(quick_sort([3, 6, 8, 10, 1, 2, 1]))'
            },
            {
                name: 'Fibonacci (Dynamic Programming)',
                desc: 'Efficient fibonacci with memoization',
                code: 'def fibonacci(n, memo={}):\n    if n in memo:\n        return memo[n]\n    if n <= 1:\n        return n\n    memo[n] = fibonacci(n - 1, memo) + fibonacci(n - 2, memo)\n    return memo[n]\n\nfor i in range(15):\n    print(f"F({i}) = {fibonacci(i)}")'
            },
        ],
        'Data Structures': [
            {
                name: 'Stack Implementation',
                desc: 'LIFO data structure with push/pop',
                code: 'class Stack:\n    def __init__(self):\n        self.items = []\n\n    def push(self, item):\n        self.items.append(item)\n\n    def pop(self):\n        if not self.is_empty():\n            return self.items.pop()\n        raise IndexError("Stack is empty")\n\n    def peek(self):\n        if not self.is_empty():\n            return self.items[-1]\n        raise IndexError("Stack is empty")\n\n    def is_empty(self):\n        return len(self.items) == 0\n\n    def size(self):\n        return len(self.items)\n\n# Example\ns = Stack()\nfor val in [10, 20, 30]:\n    s.push(val)\nprint(f"Top: {s.peek()}, Size: {s.size()}")\nprint(f"Popped: {s.pop()}")'
            },
            {
                name: 'Queue Implementation',
                desc: 'FIFO data structure with enqueue/dequeue',
                code: 'from collections import deque\n\nclass Queue:\n    def __init__(self):\n        self.items = deque()\n\n    def enqueue(self, item):\n        self.items.append(item)\n\n    def dequeue(self):\n        if not self.is_empty():\n            return self.items.popleft()\n        raise IndexError("Queue is empty")\n\n    def front(self):\n        if not self.is_empty():\n            return self.items[0]\n        raise IndexError("Queue is empty")\n\n    def is_empty(self):\n        return len(self.items) == 0\n\n    def size(self):\n        return len(self.items)\n\n# Example\nq = Queue()\nfor val in ["Task A", "Task B", "Task C"]:\n    q.enqueue(val)\nprint(f"Next: {q.front()}")\nprint(f"Processing: {q.dequeue()}")'
            },
            {
                name: 'Linked List',
                desc: 'Singly linked list with insert/search',
                code: 'class Node:\n    def __init__(self, data):\n        self.data = data\n        self.next = None\n\nclass LinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        new_node = Node(data)\n        if not self.head:\n            self.head = new_node\n            return\n        current = self.head\n        while current.next:\n            current = current.next\n        current.next = new_node\n\n    def display(self):\n        elements = []\n        current = self.head\n        while current:\n            elements.append(str(current.data))\n            current = current.next\n        return " -> ".join(elements)\n\n    def search(self, target):\n        current = self.head\n        while current:\n            if current.data == target:\n                return True\n            current = current.next\n        return False\n\n# Example\nll = LinkedList()\nfor val in [1, 2, 3, 4, 5]:\n    ll.append(val)\nprint(ll.display())\nprint(f"Found 3: {ll.search(3)}")'
            },
            {
                name: 'Binary Tree',
                desc: 'BST with insert and traversals',
                code: 'class TreeNode:\n    def __init__(self, val):\n        self.val = val\n        self.left = None\n        self.right = None\n\nclass BinarySearchTree:\n    def __init__(self):\n        self.root = None\n\n    def insert(self, val):\n        self.root = self._insert(self.root, val)\n\n    def _insert(self, node, val):\n        if not node:\n            return TreeNode(val)\n        if val < node.val:\n            node.left = self._insert(node.left, val)\n        else:\n            node.right = self._insert(node.right, val)\n        return node\n\n    def inorder(self):\n        result = []\n        self._inorder(self.root, result)\n        return result\n\n    def _inorder(self, node, result):\n        if node:\n            self._inorder(node.left, result)\n            result.append(node.val)\n            self._inorder(node.right, result)\n\n# Example\nbst = BinarySearchTree()\nfor val in [5, 3, 7, 1, 4, 6, 8]:\n    bst.insert(val)\nprint(f"In-order: {bst.inorder()}")'
            },
        ],
        'Patterns': [
            {
                name: 'Decorator Pattern',
                desc: 'Function decorator with timing',
                code: 'import time\nimport functools\n\ndef timer(func):\n    @functools.wraps(func)\n    def wrapper(*args, **kwargs):\n        start = time.perf_counter()\n        result = func(*args, **kwargs)\n        elapsed = time.perf_counter() - start\n        print(f"{func.__name__} took {elapsed:.4f}s")\n        return result\n    return wrapper\n\n@timer\ndef slow_function():\n    total = sum(i * i for i in range(1_000_000))\n    return total\n\nresult = slow_function()\nprint(f"Result: {result}")'
            },
            {
                name: 'Generator Pattern',
                desc: 'Memory-efficient iteration with yield',
                code: 'def fibonacci_gen(limit):\n    a, b = 0, 1\n    count = 0\n    while count < limit:\n        yield a\n        a, b = b, a + b\n        count += 1\n\n# Using the generator\nprint("Fibonacci sequence:")\nfor num in fibonacci_gen(10):\n    print(num, end=" ")\nprint()\n\n# Generator expression\nsquares = (x**2 for x in range(10))\nprint(f"\\nSquares: {list(squares)}")'
            },
            {
                name: 'Context Manager',
                desc: 'Custom with-statement resource management',
                code: 'from contextlib import contextmanager\nimport time\n\n@contextmanager\ndef timer_context(label="Operation"):\n    start = time.perf_counter()\n    print(f"[{label}] Starting...")\n    try:\n        yield\n    finally:\n        elapsed = time.perf_counter() - start\n        print(f"[{label}] Completed in {elapsed:.4f}s")\n\n# Usage\nwith timer_context("Computation"):\n    total = sum(range(1_000_000))\n    print(f"Sum: {total}")'
            },
            {
                name: 'List Comprehensions',
                desc: 'Pythonic data transformations',
                code: '# Basic list comprehension\nsquares = [x**2 for x in range(10)]\nprint(f"Squares: {squares}")\n\n# Filtered comprehension\nevens = [x for x in range(20) if x % 2 == 0]\nprint(f"Evens: {evens}")\n\n# Nested comprehension (matrix)\nmatrix = [[i * j for j in range(1, 5)] for i in range(1, 4)]\nprint(f"Matrix: {matrix}")\n\n# Dictionary comprehension\nword = "hello world"\nchar_count = {c: word.count(c) for c in set(word) if c != " "}\nprint(f"Char counts: {char_count}")\n\n# Set comprehension\nunique_lengths = {len(w) for w in ["hello", "world", "python", "code", "hi"]}\nprint(f"Unique lengths: {unique_lengths}")'
            },
        ],
        'File I/O': [
            {
                name: 'Read/Write Files',
                desc: 'File handling with context managers',
                code: '# Writing to a file\nwith open("example.txt", "w") as f:\n    f.write("Hello, World!\\n")\n    f.write("Python file I/O is easy.\\n")\n    f.write("Line 3 of the file.\\n")\nprint("File written successfully!")\n\n# Reading entire file\nwith open("example.txt", "r") as f:\n    content = f.read()\n    print(f"Content:\\n{content}")\n\n# Reading line by line\nwith open("example.txt", "r") as f:\n    for i, line in enumerate(f, 1):\n        print(f"Line {i}: {line.strip()}")'
            },
            {
                name: 'JSON Handling',
                desc: 'Parse and write JSON data',
                code: 'import json\n\n# Python dict to JSON\ndata = {\n    "name": "Alice",\n    "age": 30,\n    "skills": ["Python", "JavaScript", "SQL"],\n    "active": True\n}\n\n# Convert to JSON string\njson_str = json.dumps(data, indent=2)\nprint(f"JSON:\\n{json_str}")\n\n# Parse JSON string back\nparsed = json.loads(json_str)\nprint(f"\\nName: {parsed[\'name\']}")\nprint(f"Skills: {parsed[\'skills\']}")'
            },
        ],
        'OOP': [
            {
                name: 'Class with Inheritance',
                desc: 'OOP fundamentals with polymorphism',
                code: 'class Animal:\n    def __init__(self, name, sound):\n        self.name = name\n        self.sound = sound\n\n    def speak(self):\n        return f"{self.name} says {self.sound}!"\n\n    def __str__(self):\n        return f"Animal({self.name})"\n\nclass Dog(Animal):\n    def __init__(self, name, breed):\n        super().__init__(name, "Woof")\n        self.breed = breed\n\n    def fetch(self, item):\n        return f"{self.name} fetches the {item}!"\n\nclass Cat(Animal):\n    def __init__(self, name):\n        super().__init__(name, "Meow")\n\n    def purr(self):\n        return f"{self.name} is purring..."\n\n# Polymorphism\nanimals = [Dog("Rex", "Labrador"), Cat("Whiskers"), Dog("Buddy", "Golden")]\nfor animal in animals:\n    print(animal.speak())'
            },
            {
                name: 'Dataclass',
                desc: 'Modern Python dataclasses',
                code: 'from dataclasses import dataclass, field\nfrom typing import List\n\n@dataclass\nclass Student:\n    name: str\n    age: int\n    grades: List[float] = field(default_factory=list)\n\n    @property\n    def average(self):\n        return sum(self.grades) / len(self.grades) if self.grades else 0\n\n    @property\n    def status(self):\n        avg = self.average\n        if avg >= 90: return "Excellent"\n        if avg >= 70: return "Good"\n        return "Needs Improvement"\n\n# Usage\nstudents = [\n    Student("Alice", 20, [95, 87, 92, 88]),\n    Student("Bob", 22, [72, 65, 78, 80]),\n    Student("Charlie", 21, [45, 55, 60, 50]),\n]\n\nfor s in students:\n    print(f"{s.name}: avg={s.average:.1f} ({s.status})")'
            },
        ],
        'Error Handling': [
            {
                name: 'Try/Except Pattern',
                desc: 'Robust error handling patterns',
                code: 'class ValidationError(Exception):\n    def __init__(self, field, message):\n        self.field = field\n        self.message = message\n        super().__init__(f"{field}: {message}")\n\ndef validate_age(age):\n    try:\n        age = int(age)\n        if age < 0 or age > 150:\n            raise ValidationError("age", "Must be between 0 and 150")\n        return age\n    except ValueError:\n        raise ValidationError("age", "Must be a valid number")\n\n# Test cases\ntest_values = [25, "abc", -5, 200, "30"]\nfor val in test_values:\n    try:\n        result = validate_age(val)\n        print(f"Valid age: {result}")\n    except ValidationError as e:\n        print(f"Error - {e}")'
            },
        ],
    };

    var _modal = null;

    function _buildModal() {
        if (_modal) return;

        _modal = document.createElement('div');
        _modal.id = 'templates-modal';
        _modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);backdrop-filter:blur(6px);z-index:99997;display:none;align-items:center;justify-content:center;';

        var content = document.createElement('div');
        content.style.cssText = 'width:min(780px,92vw);max-height:85vh;background:#fff;border-radius:20px;box-shadow:0 25px 60px rgba(0,0,0,0.35);display:flex;flex-direction:column;overflow:hidden;animation:cmdPaletteIn 0.25s cubic-bezier(0.16,1,0.3,1);';

        var header = document.createElement('div');
        header.style.cssText = 'padding:20px 24px;border-bottom:1px solid #e5e7eb;display:flex;align-items:center;justify-content:space-between;';
        header.innerHTML = '<div style="display:flex;align-items:center;gap:10px;"><i class="fas fa-puzzle-piece" style="color:#1D4ED8;font-size:1.2rem;"></i><h3 style="margin:0;font-size:1.1rem;color:#0F172A;">Code Templates</h3></div><button onclick="document.getElementById(\'templates-modal\').style.display=\'none\'" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:#64748B;line-height:1;">&times;</button>';

        var body = document.createElement('div');
        body.style.cssText = 'flex:1;overflow-y:auto;padding:16px 24px;';

        var categories = Object.keys(TEMPLATES);
        var html = '';

        categories.forEach(function (cat) {
            html += '<div style="margin-bottom:20px;">';
            html += '<h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.08em;color:#1D4ED8;margin-bottom:10px;font-weight:700;">' + cat + '</h4>';
            html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;">';

            TEMPLATES[cat].forEach(function (tmpl, idx) {
                html += '<div class="tmpl-card" data-cat="' + cat + '" data-idx="' + idx + '" style="padding:14px 16px;border-radius:12px;border:1px solid #E2E8F0;cursor:pointer;transition:all 0.2s;" onmouseenter="this.style.borderColor=\'#1D4ED8\';this.style.background=\'rgba(29,78,216,0.05)\'" onmouseleave="this.style.borderColor=\'#E2E8F0\';this.style.background=\'transparent\'">';
                html += '<div style="font-weight:600;font-size:0.9rem;color:#1e293b;margin-bottom:4px;">' + _esc(tmpl.name) + '</div>';
                html += '<div style="font-size:0.75rem;color:#94a3b8;">' + _esc(tmpl.desc) + '</div>';
                html += '</div>';
            });

            html += '</div></div>';
        });

        body.innerHTML = html;
        content.appendChild(header);
        content.appendChild(body);
        _modal.appendChild(content);
        document.body.appendChild(_modal);

        _modal.addEventListener('click', function (e) { if (e.target === _modal) _modal.style.display = 'none'; });

        body.querySelectorAll('.tmpl-card').forEach(function (card) {
            card.addEventListener('click', function () {
                var cat = this.dataset.cat;
                var idx = parseInt(this.dataset.idx);
                var tmpl = TEMPLATES[cat][idx];
                _insertTemplate(tmpl);
            });
        });
    }

    function _insertTemplate(tmpl) {
        if (_modal) _modal.style.display = 'none';

        var cm = document.querySelector('.CodeMirror');
        if (cm && cm.CodeMirror) {
            var cmInstance = cm.CodeMirror;
            var cursor = cmInstance.getCursor();
            cmInstance.replaceRange(tmpl.code, cursor);
            cmInstance.focus();
            if (window.Toast) window.Toast.success('Template Inserted', tmpl.name);
        } else if (window._editorView) {
            var state = window._editorView.state;
            var cur = state.selection.main.head;
            var transaction = state.update({
                changes: { from: cur, insert: tmpl.code }
            });
            window._editorView.dispatch(transaction);
            if (window.Toast) window.Toast.success('Template Inserted', tmpl.name);
        } else {
            navigator.clipboard.writeText(tmpl.code).then(function () {
                if (window.Toast) window.Toast.info('Copied to Clipboard', tmpl.name + ' — paste it into the editor');
            });
        }
    }

    function _esc(s) {
        var d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
    }

    function _addEditorButton() {
        var toolbar = document.querySelector('.editor-toolbar, .toolbar, .top-bar .header-actions');
        if (!toolbar) return;

        var btn = document.createElement('button');
        btn.id = 'templateBtn';
        btn.className = 'btn-template';
        btn.title = 'Code Templates';
        btn.innerHTML = '<i class="fas fa-puzzle-piece"></i>';
        btn.style.cssText = 'background:linear-gradient(135deg,#1D4ED8,#0EA5E9);color:#fff;border:none;border-radius:10px;width:38px;height:38px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1rem;transition:all 0.2s;box-shadow:0 2px 8px rgba(29,78,216,0.28);';
        btn.addEventListener('mouseenter', function () { this.style.transform = 'scale(1.1)'; });
        btn.addEventListener('mouseleave', function () { this.style.transform = 'scale(1)'; });
        btn.addEventListener('click', function () {
            _buildModal();
            _modal.style.display = 'flex';
        });

        toolbar.appendChild(btn);
    }

    function _init() {
        var isEditor = window.location.pathname.indexOf('editor') !== -1;
        if (isEditor) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', _addEditorButton);
            } else {
                _addEditorButton();
            }
        }
    }

    _init();

    window.CodeTemplates = {
        show: function () { _buildModal(); _modal.style.display = 'flex'; },
        getAll: function () { return TEMPLATES; },
    };
})();
