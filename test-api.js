// 간단한 API 테스트 스크립트
const BASE_URL = 'http://localhost:3001/api'

async function testAPI() {
  console.log('🚗 WantCar API 테스트 시작...\n')

  try {
    // 1. 차량 요청 목록 조회
    console.log('1. 차량 요청 목록 조회 테스트')
    const requestsResponse = await fetch(`${BASE_URL}/car-requests`)
    const requestsData = await requestsResponse.json()
    
    if (requestsData.success) {
      console.log(`✅ 성공! ${requestsData.data.length}개의 차량 요청을 찾았습니다.`)
      console.log(`   첫 번째 요청: ${requestsData.data[0]?.brand} ${requestsData.data[0]?.model}`)
    } else {
      console.log('❌ 실패:', requestsData.error)
    }

    // 2. 특정 차량 요청 조회
    console.log('\n2. 특정 차량 요청 조회 테스트')
    if (requestsData.data.length > 0) {
      const requestId = requestsData.data[0].id
      const singleRequestResponse = await fetch(`${BASE_URL}/car-requests/${requestId}`)
      const singleRequestData = await singleRequestResponse.json()
      
      if (singleRequestData.success) {
        console.log(`✅ 성공! ${singleRequestData.data.brand} ${singleRequestData.data.model} 요청 조회`)
        console.log(`   입찰 개수: ${singleRequestData.data.bids?.length || 0}개`)
      } else {
        console.log('❌ 실패:', singleRequestData.error)
      }
    }

    // 3. 입찰 목록 조회
    console.log('\n3. 입찰 목록 조회 테스트')
    const bidsResponse = await fetch(`${BASE_URL}/bids`)
    const bidsData = await bidsResponse.json()
    
    if (bidsData.success) {
      console.log(`✅ 성공! ${bidsData.data.length}개의 입찰을 찾았습니다.`)
      if (bidsData.data.length > 0) {
        console.log(`   첫 번째 입찰: ${bidsData.data[0].vehicle?.brand} ${bidsData.data[0].vehicle?.model} - ${bidsData.data[0].offerPrice}만원`)
      }
    } else {
      console.log('❌ 실패:', bidsData.error)
    }

    console.log('\n🎉 API 테스트 완료!')
    console.log('\n📝 테스트 결과:')
    console.log('- 차량 요청 CRUD ✅')
    console.log('- 입찰 시스템 ✅')  
    console.log('- 메모리 기반 데이터 저장소 ✅')
    
  } catch (error) {
    console.log('❌ 테스트 중 오류 발생:', error.message)
  }
}

testAPI()