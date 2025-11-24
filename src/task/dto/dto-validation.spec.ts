import { validate } from 'class-validator'
import { plainToInstance } from 'class-transformer'
import { CreateTaskDto } from './create-task.dto'
import { UpdateTaskDto } from './update-task.dto'
import { QueryTaskDto } from './query-task.dto'
import { TaskStatus, TaskPriority } from '../task.entity'

describe('DTO Validation', () => {
  describe('CreateTaskDto', () => {
    it('should validate a valid CreateTaskDto', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        description: 'Valid description',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should require title', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        description: 'Description without title',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      expect(errors[0].property).toBe('title')
    })

    it('should reject title exceeding max length', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'a'.repeat(101), // Exceeds 100 character limit
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      expect(errors[0].property).toBe('title')
      expect(errors[0].constraints).toHaveProperty('maxLength')
    })

    it('should accept title at max length', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'a'.repeat(100), // Exactly 100 characters
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject description exceeding max length', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Title',
        description: 'a'.repeat(501), // Exceeds 500 character limit
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      expect(errors[0].property).toBe('description')
      expect(errors[0].constraints).toHaveProperty('maxLength')
    })

    it('should accept optional description', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject invalid status', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: 'INVALID_STATUS',
        priority: TaskPriority.MEDIUM,
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const statusError = errors.find((e) => e.property === 'status')
      expect(statusError).toBeDefined()
      expect(statusError?.constraints).toHaveProperty('isEnum')
    })

    it('should reject invalid priority', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: 'INVALID_PRIORITY',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const priorityError = errors.find((e) => e.property === 'priority')
      expect(priorityError).toBeDefined()
      expect(priorityError?.constraints).toHaveProperty('isEnum')
    })

    it('should accept valid ISO date string', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        dueDate: '2025-12-31',
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject invalid date format', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        dueDate: 'not-a-date',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const dateError = errors.find((e) => e.property === 'dueDate')
      expect(dateError).toBeDefined()
      expect(dateError?.constraints).toHaveProperty('isDateString')
    })

    it('should accept valid tags array', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        tags: ['urgent', 'important'],
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject non-array tags', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        tags: 'not-an-array',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const tagsError = errors.find((e) => e.property === 'tags')
      expect(tagsError).toBeDefined()
      expect(tagsError?.constraints).toHaveProperty('isArray')
    })

    it('should reject tags with non-string elements', async () => {
      const dto = plainToInstance(CreateTaskDto, {
        title: 'Valid Task',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        tags: ['valid', 123, 'another-valid'],
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const tagsError = errors.find((e) => e.property === 'tags')
      expect(tagsError).toBeDefined()
    })
  })

  describe('UpdateTaskDto', () => {
    it('should validate a valid UpdateTaskDto', async () => {
      const dto = plainToInstance(UpdateTaskDto, {
        title: 'Updated Title',
        status: TaskStatus.COMPLETED,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should accept partial updates', async () => {
      const dto = plainToInstance(UpdateTaskDto, {
        status: TaskStatus.IN_PROGRESS,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should accept empty object', async () => {
      const dto = plainToInstance(UpdateTaskDto, {})

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject invalid status in update', async () => {
      const dto = plainToInstance(UpdateTaskDto, {
        status: 'INVALID_STATUS',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const statusError = errors.find((e) => e.property === 'status')
      expect(statusError).toBeDefined()
    })

    it('should reject title exceeding max length in update', async () => {
      const dto = plainToInstance(UpdateTaskDto, {
        title: 'a'.repeat(101),
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      expect(errors[0].property).toBe('title')
    })
  })

  describe('QueryTaskDto', () => {
    it('should validate valid query parameters', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        status: TaskStatus.PENDING,
        priority: TaskPriority.HIGH,
        page: 1,
        limit: 10,
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should accept optional query parameters', async () => {
      const dto = plainToInstance(QueryTaskDto, {})

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should reject invalid status in query', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        status: 'INVALID_STATUS',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const statusError = errors.find((e) => e.property === 'status')
      expect(statusError).toBeDefined()
    })

    it('should reject invalid priority in query', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        priority: 'INVALID_PRIORITY',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const priorityError = errors.find((e) => e.property === 'priority')
      expect(priorityError).toBeDefined()
    })

    it('should reject page less than 1', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        page: '0',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const pageError = errors.find((e) => e.property === 'page')
      expect(pageError).toBeDefined()
      expect(pageError?.constraints).toHaveProperty('min')
    })

    it('should reject limit less than 1', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        limit: '0',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const limitError = errors.find((e) => e.property === 'limit')
      expect(limitError).toBeDefined()
      expect(limitError?.constraints).toHaveProperty('min')
    })

    it('should reject non-integer page', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        page: '1.5',
      })

      const errors = await validate(dto)
      expect(errors.length).toBeGreaterThan(0)
      const pageError = errors.find((e) => e.property === 'page')
      expect(pageError).toBeDefined()
      expect(pageError?.constraints).toHaveProperty('isInt')
    })

    it('should accept valid search string', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        search: 'test query',
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should accept valid tags string', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        tags: 'urgent,important',
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should accept valid sortBy and sortOrder', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        sortBy: 'createdAt',
        sortOrder: 'ASC',
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
    })

    it('should transform string numbers to integers', async () => {
      const dto = plainToInstance(QueryTaskDto, {
        page: '2',
        limit: '20',
      })

      const errors = await validate(dto)
      expect(errors).toHaveLength(0)
      expect(typeof dto.page).toBe('number')
      expect(typeof dto.limit).toBe('number')
      expect(dto.page).toBe(2)
      expect(dto.limit).toBe(20)
    })
  })
})
