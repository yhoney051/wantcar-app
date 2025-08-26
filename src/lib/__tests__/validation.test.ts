// validation.ts 테스트
import { 
  carRequestSchema, 
  bidSchema,
  validateData,
  sanitizeInput,
  safeParseInt,
  validateFileExtension,
  validateFileSize
} from '../validation'

describe('Data Validation', () => {
  describe('carRequestSchema', () => {
    const validCarRequest = {
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      brand: 'Toyota',
      model: 'Camry',
      year_from: 2020,
      year_to: 2023,
      budget_min: 3000,
      budget_max: 5000,
      region: '서울',
    }

    it('should validate a valid car request', () => {
      const result = validateData(carRequestSchema, validCarRequest)
      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
    })

    it('should reject invalid UUID', () => {
      const invalid = { ...validCarRequest, user_id: 'invalid-uuid' }
      const result = validateData(carRequestSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('user_id')
    })

    it('should reject year_from > year_to', () => {
      const invalid = { ...validCarRequest, year_from: 2023, year_to: 2020 }
      const result = validateData(carRequestSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('year_to')
    })

    it('should reject budget_min > budget_max', () => {
      const invalid = { ...validCarRequest, budget_min: 5000, budget_max: 3000 }
      const result = validateData(carRequestSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('budget_max')
    })

    it('should reject future years', () => {
      const futureYear = new Date().getFullYear() + 5
      const invalid = { ...validCarRequest, year_from: futureYear }
      const result = validateData(carRequestSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('year_from')
    })

    it('should reject too old years', () => {
      const invalid = { ...validCarRequest, year_from: 1989 }
      const result = validateData(carRequestSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('year_from')
    })
  })

  describe('bidSchema', () => {
    const validBid = {
      request_id: '123e4567-e89b-12d3-a456-426614174000',
      dealer_id: '987fcdeb-51a2-43d1-9f12-345678901234',
      offer_price: 4000,
      vehicle_data: {
        brand: 'Toyota',
        model: 'Camry',
        year: 2021,
        mileage: 30000
      }
    }

    it('should validate a valid bid', () => {
      const result = validateData(bidSchema, validBid)
      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
    })

    it('should reject negative offer price', () => {
      const invalid = { ...validBid, offer_price: -1000 }
      const result = validateData(bidSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('offer_price')
    })

    it('should reject invalid vehicle data', () => {
      const invalid = { 
        ...validBid, 
        vehicle_data: { 
          ...validBid.vehicle_data, 
          year: 1980 // too old 
        } 
      }
      const result = validateData(bidSchema, invalid)
      expect(result.success).toBe(false)
      expect(result.errors).toHaveProperty('vehicle_data.year')
    })
  })
})

describe('Utility Functions', () => {
  describe('sanitizeInput', () => {
    it('should remove HTML tags', () => {
      expect(sanitizeInput('<script>alert("xss")</script>')).toBe('alert("xss")')
    })

    it('should remove quotes', () => {
      expect(sanitizeInput('text with "quotes" and \'apostrophes\'')).toBe('text with quotes and apostrophes')
    })

    it('should remove javascript: URLs', () => {
      expect(sanitizeInput('javascript:alert("xss")')).toBe('alert("xss")')
    })

    it('should trim whitespace', () => {
      expect(sanitizeInput('  spaced text  ')).toBe('spaced text')
    })

    it('should handle non-string input', () => {
      expect(sanitizeInput(null as any)).toBe('')
      expect(sanitizeInput(undefined as any)).toBe('')
      expect(sanitizeInput(123 as any)).toBe('')
    })

    it('should limit length', () => {
      const longText = 'x'.repeat(3000)
      const result = sanitizeInput(longText)
      expect(result.length).toBeLessThanOrEqual(2000)
    })
  })

  describe('safeParseInt', () => {
    it('should parse valid integers', () => {
      expect(safeParseInt('123')).toBe(123)
      expect(safeParseInt(456)).toBe(456)
    })

    it('should handle invalid input', () => {
      expect(safeParseInt('not a number')).toBe(0)
      expect(safeParseInt('')).toBe(0)
      expect(safeParseInt(null)).toBe(0)
    })

    it('should use default value', () => {
      expect(safeParseInt('invalid', 100)).toBe(100)
    })

    it('should remove non-numeric characters', () => {
      expect(safeParseInt('$1,234.56')).toBe(1234)
    })
  })

  describe('validateFileExtension', () => {
    it('should validate allowed extensions', () => {
      expect(validateFileExtension('image.jpg', ['jpg', 'png'])).toBe(true)
      expect(validateFileExtension('document.pdf', ['pdf', 'doc'])).toBe(true)
    })

    it('should reject disallowed extensions', () => {
      expect(validateFileExtension('script.exe', ['jpg', 'png'])).toBe(false)
      expect(validateFileExtension('file.txt', ['pdf', 'doc'])).toBe(false)
    })

    it('should handle case insensitive', () => {
      expect(validateFileExtension('IMAGE.JPG', ['jpg', 'png'])).toBe(true)
    })

    it('should handle invalid filenames', () => {
      expect(validateFileExtension('', ['jpg'])).toBe(false)
      expect(validateFileExtension('noextension', ['jpg'])).toBe(false)
    })
  })

  describe('validateFileSize', () => {
    it('should validate file size in MB', () => {
      const oneMB = 1024 * 1024
      expect(validateFileSize(oneMB * 0.5, 1)).toBe(true) // 0.5MB < 1MB
      expect(validateFileSize(oneMB * 2, 1)).toBe(false) // 2MB > 1MB
      expect(validateFileSize(oneMB, 1)).toBe(true) // exactly 1MB
    })
  })
})