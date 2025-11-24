import { Test, TestingModule } from '@nestjs/testing'
import { TaskGateway } from './task.gateway'
import { Server, Socket } from 'socket.io'
import { Task, TaskStatus, TaskPriority } from './task.entity'

describe('TaskGateway', () => {
  let gateway: TaskGateway
  let mockServer: jest.Mocked<Server>

  const mockTask: Task = {
    id: '123',
    title: 'Test Task',
    description: 'Test Description',
    status: TaskStatus.PENDING,
    priority: TaskPriority.MEDIUM,
    dueDate: new Date('2025-12-31'),
    tags: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockClient: Partial<Socket> = {
    id: 'test-client-id',
    disconnect: jest.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TaskGateway],
    }).compile()

    gateway = module.get<TaskGateway>(TaskGateway)

    // Mock the WebSocket server
    mockServer = {
      emit: jest.fn(),
      on: jest.fn(),
      to: jest.fn().mockReturnThis(),
      sockets: {
        emit: jest.fn(),
      },
    } as any

    gateway.server = mockServer
  })

  it('should be defined', () => {
    expect(gateway).toBeDefined()
  })

  describe('handleConnection', () => {
    it('should log when client connects', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      gateway.handleConnection(mockClient as Socket)

      expect(consoleSpy).toHaveBeenCalledWith(
        `[WebSocket] Client connected: ${mockClient.id}`,
      )

      consoleSpy.mockRestore()
    })

    it('should handle connection with different client IDs', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
      const client1 = { id: 'client-1' } as Socket
      const client2 = { id: 'client-2' } as Socket

      gateway.handleConnection(client1)
      gateway.handleConnection(client2)

      expect(consoleSpy).toHaveBeenCalledWith(
        '[WebSocket] Client connected: client-1',
      )
      expect(consoleSpy).toHaveBeenCalledWith(
        '[WebSocket] Client connected: client-2',
      )

      consoleSpy.mockRestore()
    })
  })

  describe('handleDisconnect', () => {
    it('should log when client disconnects', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      gateway.handleDisconnect(mockClient as Socket)

      expect(consoleSpy).toHaveBeenCalledWith(
        `[WebSocket] Client disconnected: ${mockClient.id}`,
      )

      consoleSpy.mockRestore()
    })

    it('should handle disconnection with different client IDs', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
      const client1 = { id: 'client-1' } as Socket
      const client2 = { id: 'client-2' } as Socket

      gateway.handleDisconnect(client1)
      gateway.handleDisconnect(client2)

      expect(consoleSpy).toHaveBeenCalledWith(
        '[WebSocket] Client disconnected: client-1',
      )
      expect(consoleSpy).toHaveBeenCalledWith(
        '[WebSocket] Client disconnected: client-2',
      )

      consoleSpy.mockRestore()
    })
  })

  describe('emitTaskCreated', () => {
    it('should emit task:created event with task data', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      gateway.emitTaskCreated(mockTask)

      expect(mockServer.emit).toHaveBeenCalledWith('task:created', mockTask)
      expect(consoleSpy).toHaveBeenCalledWith(
        `[WebSocket] Emitted task:created for task ${mockTask.id}`,
      )

      consoleSpy.mockRestore()
    })

    it('should emit multiple task:created events', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
      const task1 = { ...mockTask, id: 'task-1', title: 'Task 1' }
      const task2 = { ...mockTask, id: 'task-2', title: 'Task 2' }

      gateway.emitTaskCreated(task1)
      gateway.emitTaskCreated(task2)

      expect(mockServer.emit).toHaveBeenCalledTimes(2)
      expect(mockServer.emit).toHaveBeenNthCalledWith(1, 'task:created', task1)
      expect(mockServer.emit).toHaveBeenNthCalledWith(2, 'task:created', task2)

      consoleSpy.mockRestore()
    })
  })

  describe('emitTaskUpdated', () => {
    it('should emit task:updated event with task data', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      gateway.emitTaskUpdated(mockTask)

      expect(mockServer.emit).toHaveBeenCalledWith('task:updated', mockTask)
      expect(consoleSpy).toHaveBeenCalledWith(
        `[WebSocket] Emitted task:updated for task ${mockTask.id}`,
      )

      consoleSpy.mockRestore()
    })

    it('should emit task:updated for different task states', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
      const pendingTask = { ...mockTask, status: TaskStatus.PENDING }
      const completedTask = { ...mockTask, status: TaskStatus.COMPLETED }

      gateway.emitTaskUpdated(pendingTask)
      gateway.emitTaskUpdated(completedTask)

      expect(mockServer.emit).toHaveBeenCalledWith('task:updated', pendingTask)
      expect(mockServer.emit).toHaveBeenCalledWith(
        'task:updated',
        completedTask,
      )

      consoleSpy.mockRestore()
    })
  })

  describe('emitTaskDeleted', () => {
    it('should emit task:deleted event with task id', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()
      const taskId = '123'

      gateway.emitTaskDeleted(taskId)

      expect(mockServer.emit).toHaveBeenCalledWith('task:deleted', {
        id: taskId,
      })
      expect(consoleSpy).toHaveBeenCalledWith(
        `[WebSocket] Emitted task:deleted for task ${taskId}`,
      )

      consoleSpy.mockRestore()
    })

    it('should emit task:deleted for multiple task ids', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      gateway.emitTaskDeleted('task-1')
      gateway.emitTaskDeleted('task-2')
      gateway.emitTaskDeleted('task-3')

      expect(mockServer.emit).toHaveBeenCalledTimes(3)
      expect(mockServer.emit).toHaveBeenNthCalledWith(1, 'task:deleted', {
        id: 'task-1',
      })
      expect(mockServer.emit).toHaveBeenNthCalledWith(2, 'task:deleted', {
        id: 'task-2',
      })
      expect(mockServer.emit).toHaveBeenNthCalledWith(3, 'task:deleted', {
        id: 'task-3',
      })

      consoleSpy.mockRestore()
    })
  })

  describe('server initialization', () => {
    it('should have server property defined after initialization', () => {
      expect(gateway.server).toBeDefined()
      expect(gateway.server).toBe(mockServer)
    })
  })
})
