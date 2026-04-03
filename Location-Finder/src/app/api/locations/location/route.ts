import { NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/admin'

export async function PUT(
  request: Request,
  { params }: { params: { location: string } }
) {
  try {
    const body = await request.json()
    const supabase = createAdminClient()
    const oldName = decodeURIComponent(params.location)
    
    // If name changed, delete old record
    if (oldName !== body.name) {
      const { error: deleteError } = await supabase
        .from('locations')
        .delete()
        .eq('location', oldName)
      
      if (deleteError) {
        return NextResponse.json(
          { error: deleteError.message },
          { status: 500 }
        )
      }
    }
    
    const locationData = {
      location: body.name,
      coordinates: body.coordinates,
      location_type: body.locationCategory,
      country: body.country,
    }

    // Avoid onConflict by checking current row. If exists, update by id; otherwise insert.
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
      { error: 'Failed to update location' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { location: string } }
) {
  try {
    const supabase = createAdminClient()
    const locationName = decodeURIComponent(params.location)
    
    const { error } = await supabase
      .from('locations')
      .delete()
      .eq('location', locationName)
    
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
      { error: 'Failed to delete location' },
      { status: 500 }
    )
  }
}