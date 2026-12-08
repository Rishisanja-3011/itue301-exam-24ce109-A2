# MediSlot Clinic

MediSlot lets patients book and track clinic visits. The React app uses an Express REST API backed by MongoDB. Doctors manage visits in the Doctor Panel. Admins set consultation fees and booking availability in Manage doctors.

## Run locally

Use Node.js 20 or later and a MongoDB Atlas cluster. Create a database user, add your current IP address to the project IP access list, and copy the Node.js driver connection string. Insert your database user credentials and put `/medislot` after the cluster hostname so the app uses the intended database. [Connect to an Atlas cluster](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

From the repository root, open PowerShell and start the backend:

```powershell
cd backend
npm.cmd ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Edit .env to set the Atlas MONGO_URI and a private JWT_SECRET.
npm.cmd run seed
npm.cmd start
```

From the repository root, open a second terminal and start the frontend:

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Visit `http://localhost:5173`. The default API base is `http://localhost:4000/api/v1`. Update `VITE_API_URL` if the API runs elsewhere. The seed command inserts three doctors, including one unavailable doctor, and can be rerun without resetting availability.

Create one patient account through the app and a second account for the doctor demo. In Atlas Data Explorer, open `medislot.User` and change the second user's `role` to `doctor`. To give a named doctor their own queue, set that user's `doctorId` to the matching `medislot.Doctor` document's ObjectId. Sign in again after changing these fields. Public registration always creates a patient.

Open separate tabs for the patient and doctor. After a patient books, use **Check in**, **Start consultation**, and **Complete visit** in the Doctor Panel. Each successful update opens the corresponding queue tab. My Appointments updates its status badges automatically every five seconds.

## REST endpoints

Protected endpoints require `Authorization: Bearer <token>`. Appointment PATCH endpoints use the MongoDB `_id` returned in the appointment response.

| Method | Path under `/api/v1` | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/doctors` | Public |
| PATCH | `/doctors/:id` | Doctor |
| PATCH | `/doctors/:id/settings` | Admin |
| POST | `/appointments` | Patient |
| GET | `/appointments/my` | Patient |
| GET | `/appointments/queue` | Doctor |
| PATCH | `/appointments/:id/cancel` | Appointment owner |
| PATCH | `/appointments/:id/status` | Doctor |

**Richardson maturity level 2.** The API exposes resources through distinct URIs and uses HTTP methods and status codes to express operations and outcomes.  
Clients use documented routes because the API does not include hypermedia links for available actions.

Dates use the clinic calendar in Asia/Kolkata and are stored at UTC midnight. Booking requires `doctorId`, an ISO calendar `date`, `timeSlot`, and `visitType`. The API calculates the fee from the doctor's current fee. For status updates, send a body such as `{"status":"checked-in"}` for a currently booked appointment.

A patient can have one non-cancelled visit per date and time, regardless of the doctor. An overlapping booking returns HTTP 409 and names the doctor on the existing visit. Cancelling a booked visit makes that time available again.

For an admin update, send `consultationFee`, `isAvailable`, or both to `PATCH /doctors/:id/settings`. Saving clears the doctor-list cache. New bookings use the saved consultation fee and availability.

## Performance evidence

### Task 2 — frontend bundle

| Doctor Panel import | Main JS (kB) | Gzip (kB) |
| --- | ---: | ---: |
| Eager | 281.62 | 88.76 |
| Lazy | 278.28 | 88.02 |

Vite emitted a separate 3.51 kB DoctorPanel chunk (1.43 kB gzip). The lazy import reduced the main JavaScript bundle by about 3.34 kB.

Run `npm.cmd run build` in `frontend` for the lazy build. To reproduce the eager baseline, temporarily replace the dynamic import in `src/main.jsx` with a static import of the same Doctor Panel and rebuild. Restore the dynamic import and rebuild before previewing.

For the network capture, run `npm.cmd run preview`, open DevTools Network, disable caching, and select Slow 3G. Start on the sign-in page and then sign in as the demo doctor to see the separate DoctorPanel chunk requested when `/doctor` opens.

### Task 5 — doctor list cache

Measured with Newman's Postman collection runner against the local API and a temporary MongoDB 8.2 database.

| Response header | Trial 1 (ms) | Trial 2 (ms) | Trial 3 (ms) | Average (ms) |
| --- | ---: | ---: | ---: | ---: |
| `X-Cache: MISS` | 9 | 9 | 7 | 8.33 |
| `X-Cache: HIT` | 3 | 2 | 7 | 4.00 |

Cache hits averaged 4.00 ms because they served the doctor list from memory and skipped the MongoDB query, while misses averaged 8.33 ms.

To reproduce in Postman, toggle a doctor's availability with the authenticated PATCH endpoint, then send two GET requests to `/api/v1/doctors` within 60 seconds. The first should show `X-Cache: MISS` and the second `X-Cache: HIT`. Repeat for three pairs.

### Task 5 — background reminder

The same test run recorded this API console output:

```text
[REMINDER] start 2026-12-08T08:28:15.918Z MS-c5d5b9f1-d96c-4962-8c7c-7be543f86e24 Dr. Anaya Patel 2026-12-10 09:00
[POST] [/api/v1/appointments] [201] [35.87 ms]
[REMINDER] done 2026-12-08T08:28:17.933Z MS-c5d5b9f1-d96c-4962-8c7c-7be543f86e24
```

The booking response finished in 35.87 ms. The simulated reminder completed about two seconds after it started.

### Scaling across three API instances

- Each instance has its own doctor cache. A local invalidation leaves the other copies stale, so move the cache and invalidation to shared Redis.
- Each EventEmitter runs in one process and loses pending work on a crash. Use a durable queue and separate worker, with a transactional outbox to publish saved bookings reliably.
- Two instances can both pass the initial slot lookup. MongoDB's partial unique indexes protect the doctor and patient slots for new bookings, and the losing request returns HTTP 409. The patient lookup also checks records created before the patient constraint was added.
- All API instances can serve any request when authentication is based on the same JWT verification key and persistent state lives in shared services.

## Exam report

Save the PDF as `24ce109_SetB_Report.pdf`. Capture the filtered appointment cards, Postman booking responses (201 and 409), Vite build output and Slow 3G Network tab, Postman cache headers, reminder console output, and the saved appointment in Atlas. Include a structured validation error, for example a booking with an invalid time slot returning HTTP 400.
