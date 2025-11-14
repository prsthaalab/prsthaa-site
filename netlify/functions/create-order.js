const { createClient } = require('@supabase/supabase-js')

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }
  try {
    const body = JSON.parse(event.body || '{}')
    const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY)

    const order = {
      customer_name: body.customer_name,
      customer_email: body.customer_email,
      shipping_address: body.shipping_address || '',
      items: body.items || [],
      file_paths: body.file_paths || [],
      total: body.total || 0
    }

    const { data, error } = await supabase.from('orders').insert([order])

    if (error) {
      console.error('Supabase insert error', error)
      return { statusCode: 500, body: JSON.stringify({ error: error.message || error }) }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, order: data[0] })
    }
  } catch (err) {
    console.error(err)
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) }
  }
}
