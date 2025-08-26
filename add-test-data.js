// API를 통한 테스트 데이터 추가
const BASE_URL = 'http://localhost:3002'

async function addTestData() {
  console.log('🎯 테스트 데이터 추가 시작...')
  
  try {
    // 1. 구매자 사용자 생성
    console.log('1. 구매자 생성...')
    const buyerResponse = await fetch(`${BASE_URL}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'buyer@gmail.com',
        password: 'password123',
        name: '김구매자',
        phone: '010-1234-5678',
        role: 'BUYER'
      })
    })
    
    const buyerData = await buyerResponse.json()
    console.log('구매자 생성 결과:', buyerData)
    
    // 2. 딜러 사용자 생성
    console.log('2. 딜러 생성...')
    const dealerResponse = await fetch(`${BASE_URL}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'dealer@gmail.com',
        password: 'password123',
        name: '이딜러',
        phone: '010-9876-5432',
        role: 'DEALER'
      })
    })
    
    const dealerData = await dealerResponse.json()
    console.log('딜러 생성 결과:', dealerData)
    
    // 3. 사용자가 성공적으로 생성되었다면 차량 요청 생성
    if (buyerData.success && buyerData.data) {
      console.log('3. 차량 요청 생성...')
      const requestResponse = await fetch(`${BASE_URL}/api/car-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: buyerData.data.id,
          brand: '현대',
          model: '소나타',
          year_from: 2020,
          year_to: 2023,
          budget_min: 20000000,
          budget_max: 30000000,
          region: '서울',
          fuel_type: '가솔린',
          transmission: '자동',
          description: '깨끗한 차량을 찾고 있습니다.',
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        })
      })
      
      const requestData = await requestResponse.json()
      console.log('차량 요청 생성 결과:', requestData)
    }
    
    console.log('✅ 테스트 데이터 추가 완료!')
    
  } catch (error) {
    console.error('❌ 테스트 데이터 추가 실패:', error.message)
  }
}

addTestData()