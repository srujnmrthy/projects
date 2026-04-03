// /app/api/gps/route.ts
import { NextResponse } from 'next/server';
import { DatabaseDataRequest, GPSPointArray } from 'types/gps';
import { InfluxDB } from '@influxdata/influxdb-client';

interface InfluxGpsRow {
  _time: string;
  latitude: string | number;
  longitude: string | number;
  speedInKmh?: string | number;
  speed?: string | number;
  device_id?: string;
  trailer?: string;
  client_id?: string;
  [key: string]: unknown;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { client_id, start_time, end_time } = body as DatabaseDataRequest;
    
    console.log('GPS API request received:', { client_id, start_time, end_time });
    
    if (!client_id) {
      console.error('Missing client_id parameter');
      return NextResponse.json({ error: 'client_id is required' }, { status: 400 });
    }
    
    if (!start_time || !end_time) {
      console.error('Missing time parameters');
      return NextResponse.json({ error: 'start_time and end_time are required' }, { status: 400 });
    }
    
    if (!process.env.INFLUX_URL || !process.env.INFLUX_TOKEN || !process.env.INFLUX_ORG || !process.env.INFLUX_BUCKET) {
      console.error('Missing InfluxDB environment variables');
      return NextResponse.json(
        { error: 'Server configuration error: InfluxDB settings missing' }, 
        { status: 500 }
      );
    }
    
    const influxdb = new InfluxDB({ 
      url: process.env.INFLUX_URL, 
      token: process.env.INFLUX_TOKEN 
    });
    
    const queryApi = influxdb.getQueryApi(process.env.INFLUX_ORG);
    
    const query = `
      from(bucket: "${process.env.INFLUX_BUCKET}")
        |> range(start: ${start_time}, stop: ${end_time})
        |> filter(fn: (r) => r.device_name == "${client_id}" or r.client_id == "${client_id}")
        |> filter(fn: (r) => r._measurement == "GPS")
        |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> filter(fn: (r) =>
            exists r.latitude and exists r.longitude and
            r.latitude >= -90.0 and r.latitude <= 90.0 and
            r.longitude >= -180.0 and r.longitude <= 180.0 and
            r.latitude != 0.0 and r.longitude != 0.0
        )
        |> keep(columns: ["_time", "latitude", "longitude", "speedInKmh", "speed", "device_id", "trailer", "client_id"])
        |> sort(columns: ["_time"])
    `;

    
    console.log(`Querying InfluxDB for device ${client_id} from ${start_time} to ${end_time}`);
    console.log('Query:', query);
    
    try {
      const result = await queryApi.collectRows<InfluxGpsRow>(query);
      
      if (result && result.length > 0) {
        console.log(`Found ${result.length} GPS records for device ${client_id}`);
        
        const data = result.map((row: InfluxGpsRow) => ({
          _time: row._time,
          latitude: parseFloat(String(row.latitude)) || 0,
          longitude: parseFloat(String(row.longitude)) || 0,
          speedInKmh: parseFloat(String(row.speedInKmh || row.speed || 0)),
          device_id: row.device_id || "",
          trailer: row.trailer || ""
        }));
        
        const response: GPSPointArray = {
          client_id: client_id,
          data: data
        };
        
        return NextResponse.json(response);
      } else {
        console.log(`No GPS data found for device ${client_id}`);
        
        const emptyResponse: GPSPointArray = {
          client_id: client_id,
          data: []
        };
        
        return NextResponse.json(emptyResponse);
      }
    } catch (influxError) {
      console.error('InfluxDB query error:', influxError);
      return NextResponse.json(
        { 
          error: 'Failed to execute InfluxDB query',
          details: influxError instanceof Error ? influxError.message : 'Unknown error',
          query: query 
        }, 
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('General API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An unexpected error occurred' }, 
      { status: 500 }
    );
  }
}