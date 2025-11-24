import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { io, Socket } from 'socket.io-client'
import { AppModule } from '../src/app.module'
import { TaskStatus, TaskPriority } from '../src/task/task.entity'

describe('WebSocket (e2e)', () => {
  let app: INestApplication
  let client: Socket
  let serverUrl: string

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    await app.init()
    await app.listen(0) // Use random port

    const server = app.getHttpServer()
    const address = server.address()
    const port = typeof address === 'string' ? 3000 : address.port
    serverUrl = `http://localhost:${port}`
  })

  afterAll(async () => {
    if (client?.connected) {
      client.disconnect()
    }
    await app.close()
  })

  beforeEach((done) => {
    client = io(serverUrl, {
      transports: ['websocket'],
      forceNew: true,
    })
    client.on('connect', () => {
      done()
    })
  })

  afterEach(() => {
    if (client?.connected) {
      client.disconnect()
    }
  })

  describe('Connection', () => {
    it('should successfully connect to WebSocket server', (done) => {
      expect(client.connected).toBe(true)
      done()
    })

    it('should handle multiple client connections', (done) => {
      const client2 = io(serverUrl, {
        transports: ['websocket'],
        forceNew: true,
      })

      client2.on('connect', () => {
        expect(client.connected).toBe(true)
        expect(client2.connected).toBe(true)
        client2.disconnect()
        done()
      })
    })

    it('should handle client disconnection', (done) => {
      client.on('disconnect', () => {
        expect(client.connected).toBe(false)
        done()
      })
      client.disconnect()
    })
  })

  describe('Task Events', () => {
    it('should receive task:created event when task is created', (done) => {
      client.on('task:created', (task) => {
        expect(task).toHaveProperty('id')
        expect(task).toHaveProperty('title')
        expect(task.title).toBe('WebSocket Test Task')
        expect(task.status).toBe(TaskStatus.PENDING)
        done()
      })

      // Trigger task creation via HTTP
      fetch(`${serverUrl}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'WebSocket Test Task',
          status: TaskStatus.PENDING,
          priority: TaskPriority.MEDIUM,
        }),
      })
    })

    it('should receive task:updated event when task is updated', (done) => {
      let createdTaskId: string

      // First create a task
      fetch(`${serverUrl}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Task to Update',
          status: TaskStatus.PENDING,
          priority: TaskPriority.LOW,
        }),
      })
        .then((res) => res.json())
        .then((task) => {
          createdTaskId = task.id

          // Listen for update event
          client.on('task:updated', (updatedTask) => {
            expect(updatedTask.id).toBe(createdTaskId)
            expect(updatedTask.status).toBe(TaskStatus.COMPLETED)
            done()
          })

          // Update the task
          fetch(`${serverUrl}/tasks/${createdTaskId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              status: TaskStatus.COMPLETED,
            }),
          })
        })
    })

    it('should receive task:deleted event when task is deleted', (done) => {
      let createdTaskId: string

      // First create a task
      fetch(`${serverUrl}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Task to Delete',
          status: TaskStatus.PENDING,
          priority: TaskPriority.LOW,
        }),
      })
        .then((res) => res.json())
        .then((task) => {
          createdTaskId = task.id

          // Listen for delete event
          client.on('task:deleted', (data) => {
            expect(data.id).toBe(createdTaskId)
            done()
          })

          // Delete the task
          fetch(`${serverUrl}/tasks/${createdTaskId}`, {
            method: 'DELETE',
          })
        })
    })

    it('should broadcast task:created to multiple clients', (done) => {
      const client2 = io(serverUrl, {
        transports: ['websocket'],
        forceNew: true,
      })

      let receivedByClient1 = false
      let receivedByClient2 = false

      const checkBothReceived = () => {
        if (receivedByClient1 && receivedByClient2) {
          client2.disconnect()
          done()
        }
      }

      client.on('task:created', (task) => {
        expect(task.title).toBe('Broadcast Test Task')
        receivedByClient1 = true
        checkBothReceived()
      })

      client2.on('connect', () => {
        client2.on('task:created', (task) => {
          expect(task.title).toBe('Broadcast Test Task')
          receivedByClient2 = true
          checkBothReceived()
        })

        // Create task after both clients are connected
        fetch(`${serverUrl}/tasks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: 'Broadcast Test Task',
            status: TaskStatus.PENDING,
            priority: TaskPriority.HIGH,
          }),
        })
      })
    })

    it('should receive task:updated with complete task data', (done) => {
      fetch(`${serverUrl}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'Complete Data Test',
          description: 'Original description',
          status: TaskStatus.PENDING,
          priority: TaskPriority.MEDIUM,
        }),
      })
        .then((res) => res.json())
        .then((task) => {
          client.on('task:updated', (updatedTask) => {
            expect(updatedTask.id).toBe(task.id)
            expect(updatedTask.title).toBe('Updated Title')
            expect(updatedTask.description).toBe('Original description')
            expect(updatedTask.priority).toBe(TaskPriority.HIGH)
            expect(updatedTask).toHaveProperty('createdAt')
            expect(updatedTask).toHaveProperty('updatedAt')
            done()
          })

          fetch(`${serverUrl}/tasks/${task.id}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: 'Updated Title',
              priority: TaskPriority.HIGH,
            }),
          })
        })
    })

    it('should handle rapid task creation events', (done) => {
      const tasksReceived: any[] = []
      const taskCount = 5

      client.on('task:created', (task) => {
        tasksReceived.push(task)
        if (tasksReceived.length === taskCount) {
          expect(tasksReceived).toHaveLength(taskCount)
          tasksReceived.forEach((t, index) => {
            expect(t.title).toBe(`Rapid Task ${index + 1}`)
          })
          done()
        }
      })

      // Create multiple tasks rapidly
      for (let i = 1; i <= taskCount; i++) {
        fetch(`${serverUrl}/tasks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: `Rapid Task ${i}`,
            status: TaskStatus.PENDING,
            priority: TaskPriority.LOW,
          }),
        })
      }
    })
  })

  describe('Error Handling', () => {
    it('should not crash server when client disconnects abruptly', (done) => {
      const client2 = io(serverUrl, {
        transports: ['websocket'],
        forceNew: true,
      })

      client2.on('connect', () => {
        // Disconnect abruptly
        client2.disconnect()

        // Verify main client still works
        setTimeout(() => {
          expect(client.connected).toBe(true)
          done()
        }, 100)
      })
    })
  })
})
