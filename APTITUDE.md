
# Part A – Aptitude and Fundamentals

## Multiple Choice Questions

1.C) 42
2.C) Some Razzies are Bloops
3.B) 15 days
4.B) Hour 2
5.C) -4%
6.B) 12
7.B) 2
8.C) A D C B
9.C) 403
10.B) SELECT user_id FROM orders GROUP BY user_id HAVING SUM(amount) > 500;
11.A) O(1)
12.C) In environment variables on the server, kept out of the repository
13.B) Revoke or rotate the key immediately, then remove it from the history
14.B) useEffect
15.B) The browser is blocking a cross-origin request, so the API must allow that origin in its CORS header

## Short Answers

### S1. Explain what happens from typing a URL into a browser to seeing a web page.

-> When we enter a URL in the browser, the browser first finds the server's IP address using DNS. Then it establishes a connection with the server using HTTP/HTTPS. The browser sends a request to the server and the server processes it. The server may fetch data from a database and sends back an HTML, CSS and JavaScript response. Finally, the browser loads these files, processes them and displays the web page.

### S2. Describe a bug that took you more than an hour to fix. How did you find it, and what did you learn?

-> While working on my Mood Board project, I faced an issue where artwork images showed blurred placeholders instead of loading the full images. I also faced deployment issues, including a missing PostgreSQL driver on Render and 404 errors when refreshing nested routes on Vercel. I debugged these issues by checking error logs, reviewing the code and configuration files and testing different solutions. It took time to identify and fix each issue. I learned that debugging is an important part of development and that understanding deployment configurations is just as important as writing code.