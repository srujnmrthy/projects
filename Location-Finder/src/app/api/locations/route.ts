import { NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/admin'

export async function GET() {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase
      .from('locations')
      .select('location, coordinates, location_type, country')
    
    if (error) {
      console.error('Supabase error:', error)
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ data })
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch locations' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const supabase = createAdminClient()
    
    const locationData = {
      location: body.name,
      coordinates: body.coordinates,
      location_type: body.locationCategory,
      country: body.country,
    }

    // Use explicit insert/update instead of upsert with onConflict to support schemas
    // where 'location' is not a unique key.
    const { data: existing, error: selectError } = await supabase
      .from('locations')
      .select('id')
      .eq('location', locationData.location)
      .maybeSingle()

    if (selectError) {
      return NextResponse.json(
        { error: selectError.message },
        { status: 500 }
      )
    }

    let error = null
    if (existing?.id) {
      const updateResult = await supabase
        .from('locations')
        .update(locationData)
        .eq('id', existing.id)
      error = updateResult.error
    } else {
      const insertResult = await supabase
        .from('locations')
        .insert(locationData)
      error = insertResult.error
    }

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Failed to create location' },
      { status: 500 }
    )
  }
}