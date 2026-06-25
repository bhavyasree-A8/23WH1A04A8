# Stage 1
## Problem Statement

The notification system should support sending and managing notifications for students. The system should expose REST APIs that allow creating, retrieving, updating, and deleting notifications while supporting real-time delivery.

### REST APIs

#### 1. Create Notification

**POST** `/api/v1/notifications`

Request

```json
{
  "studentId": "12345",
  "type": "Result",
  "title": "Semester Result",
  "message": "Your Semester 6 results are published."
}
```

Response

```json
{
  "notificationId": "uuid",
  "status": "created"
}
```

---

#### 2. Get All Notifications

**GET** `/api/v1/notifications`

Response

```json
[
  {
    "notificationId":"uuid",
    "studentId":"12345",
    "type":"Result",
    "title":"Semester Result",
    "message":"Your Semester 6 results are published.",
    "status":"unread",
    "createdAt":"2026-06-25T12:00:00Z"
  }
]
```

---

#### 3. Get Notification by ID

**GET**

```text
/api/v1/notifications/{notificationId}
```

---

#### 4. Update Notification

**PUT**

```text
/api/v1/notifications/{notificationId}
```

Request

```json
{
  "title":"Updated Title",
  "message":"Updated Message"
}
```

---

#### 5. Delete Notification

**DELETE**

```text
/api/v1/notifications/{notificationId}
```

Response

```json
{
  "message":"Notification deleted successfully"
}
```

---

#### 6. Mark Notification as Read

**PATCH**

```text
/api/v1/notifications/{notificationId}/read
```

Response

```json
{
  "status":"read"
}
```

---

### Real-Time Notification Mechanism

The system uses **WebSockets** to deliver notifications instantly to connected students. When a notification is created, it is stored in the database and simultaneously pushed to the student's active WebSocket connection. If the student is offline, the notification remains stored and is delivered when the student fetches notifications using the REST API.
# Stage 2
## Database Selection

I would use **PostgreSQL** because the notification system stores structured data with clear relationships between students and notifications. PostgreSQL provides ACID compliance, indexing, transactions, and efficient querying for notification history.

### Database Schema

#### Students

| Column | Type |
|---------|------|
| student_id | UUID (PK) |
| name | VARCHAR |
| email | VARCHAR |

#### Notifications

| Column | Type |
|---------|------|
| notification_id | UUID (PK) |
| student_id | UUID (FK) |
| notification_type | ENUM('Event','Result','Placement') |
| title | VARCHAR |
| message | TEXT |
| status | ENUM('Unread','Read') |
| created_at | TIMESTAMP |

### Relationships

- One student can have many notifications.
- Each notification belongs to one student.

### Potential Scaling Issues

- Large number of notification records.
- Slow retrieval of recent notifications.
- High write throughput during placement seasons.

### Optimizations

- Index on `student_id`.
- Index on `created_at`.
- Composite index on `(student_id, created_at DESC)`.
- Partition notifications table by month if data grows significantly.
- Archive old notifications periodically.

# Stage 3
## Slow Query Analysis

### Query

```sql
SELECT *
FROM notifications
WHERE student_id = '12345'
  AND notification_type = 'Placement'
ORDER BY created_at DESC;
```

### Why the query may be slow

- The query scans a large number of rows if indexes are missing.
- Using `SELECT *` retrieves unnecessary columns.
- Sorting by `created_at` without an index increases execution time.

### Indexes to Improve Performance

```sql
CREATE INDEX idx_student_type_created
ON notifications(student_id, notification_type, created_at DESC);
```

### Optimized Query

```sql
SELECT
    notification_id,
    title,
    message,
    notification_type,
    status,
    created_at
FROM notifications
WHERE student_id = '12345'
  AND notification_type = 'Placement'
ORDER BY created_at DESC;
```

### Why This Is Better

- Uses a composite index.
- Reads only the required columns instead of `SELECT *`.
- Retrieves placement notifications for a student efficiently while maintaining the required order.

# Stage 4
## Pagination Design

### API

**GET**

```text
/api/v1/notifications?studentId=12345&page=1&limit=10
```

### Request Parameters

| Parameter | Description |
|-----------|-------------|
| studentId | Student whose notifications are requested |
| page | Current page number |
| limit | Number of notifications per page |

### Response

```json
{
  "page": 1,
  "limit": 10,
  "totalRecords": 250,
  "totalPages": 25,
  "notifications": [
    {
      "notificationId": "uuid",
      "title": "Placement Drive",
      "message": "Amazon hiring starts tomorrow.",
      "status": "Unread",
      "createdAt": "2026-06-25T10:00:00Z"
    }
  ]
}
```

### Pagination Strategy

- Use **LIMIT** and **OFFSET** in SQL.
- Sort notifications by `created_at DESC` so the newest notifications appear first.
- Return the total number of records and total pages for frontend navigation.

### Example SQL

```sql
SELECT notification_id,
       title,
       message,
       status,
       created_at
FROM notifications
WHERE student_id = '12345'
ORDER BY created_at DESC
LIMIT 10 OFFSET 0;
```

### Benefits

- Reduces database load.
- Improves response time.
- Avoids sending thousands of notifications in a single request.
- Makes the API scalable for large datasets.

# Stage 5
## Scalable Notification Architecture

### High-Level Architecture

```
                 +----------------------+
                 |      Client App      |
                 +----------+-----------+
                            |
                     HTTPS / WebSocket
                            |
                     +------+------+
                     | API Gateway |
                     +------+------+
                            |
                  +---------+---------+
                  | Notification API  |
                  +---------+---------+
                            |
          +-----------------+-----------------+
          |                                   |
          v                                   v
 +-------------------+              +------------------+
 | PostgreSQL        |              | Message Queue    |
 | Notifications DB  |              | (RabbitMQ/Kafka) |
 +-------------------+              +--------+---------+
                                             |
                                             v
                                  +----------------------+
                                  | Notification Worker  |
                                  +----------+-----------+
                                             |
                        +--------------------+--------------------+
                        |                                         |
                        v                                         v
                Push Notifications                        Email/SMS Service
```

### Components

- **API Gateway** – Receives client requests and routes them to the Notification API.
- **Notification API** – Validates requests, stores notifications, and publishes events.
- **PostgreSQL** – Stores notification records and status.
- **Message Queue (RabbitMQ/Kafka)** – Processes notifications asynchronously.
- **Notification Worker** – Consumes messages and sends notifications.
- **Push/Email/SMS Services** – Deliver notifications through different channels.

### Scalability Considerations

- Deploy multiple Notification API instances behind a load balancer.
- Use a message queue to prevent blocking API requests.
- Cache frequently accessed data using Redis.
- Partition the notifications table as data grows.
- Monitor services using centralized logging and metrics.

### Reliability

- Retry failed notification deliveries.
- Use dead-letter queues for failed messages.
- Store delivery status for each notification.
- Ensure idempotent processing to avoid duplicate notifications.

# Stage 6
