// 간단한 데이터베이스 설정
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://gkhragajudaweahuxupx.supabase.co'
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdraHJhZ2FqdWRhd2VhaHV4dXB4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NTkzMjEzMiwiZXhwIjoyMDcxNTA4MTMyfQ.p2LpdhrHCjlDZ84haJ_uuX_Gf6ahuFHnGxE_fjp4B6Q'

const supabase = createClient(supabaseUrl, serviceRoleKey)

async function testConnection() {
  console.log('🔧 연결 테스트...')
  
  try {
    // 간단한 쿼리로 연결 테스트
    const { data, error } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .limit(1)
      
    if (error) {
      console.log('❌ Connection Error:', error.message)
    } else {
      console.log('✅ Connection successful!')
      console.log('Data:', data)
    }

    // 더 직접적인 방법으로 테스트
    const { data: version, error: versionError } = await supabase
      .rpc('version')
      
    if (versionError) {
      console.log('❌ Version Error:', versionError.message)
    } else {
      console.log('✅ Database version:', version)
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message)
  }
}

testConnection()