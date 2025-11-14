const { createClient } = require('@supabase/supabase-js')

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }
  try {
    const body = JSON.parse(event.body || '{}')
    const filename = body.filename
    if (!filename) return { statusCode: 400, body: 'Missing filename' }

    const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY)

    const bucket = 'uploads'
    const filePath = `${Date.now()}_${filename}`

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUploadUrl(filePath, 60)

    if (error) {
      console.error('Supabase signed-url error', error)
      return { statusCode: 500, body: JSON.stringify({ error: error.message || error }) }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ uploadUrl: data.signedUrl, path: filePath })
    }
  } catch (err) {
    console.error(err)
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) }
  }
}
