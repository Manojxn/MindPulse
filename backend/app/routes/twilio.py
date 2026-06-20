import base64
import json
import asyncio
from fastapi import APIRouter, WebSocket, Response
import websockets
from app.config import settings

router = APIRouter()

@router.post("/twilio/voice")
async def twilio_voice():
    """
    Twilio voice webhook endpoint.
    Instructs Twilio to connect the audio call to our WebSocket stream.
    """
    host = settings.HOST_URL or "localhost:8000"
    
    # We build the TwiML response telling Twilio to connect to our secure websocket stream
    # Twilio connects to wss:// or ws:// depending on host configuration (ngrok uses wss://)
    protocol = "wss" if "localhost" not in host else "ws"
    
    twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Joey">Hello! Connecting you to your MindPulse AI Wellness Mentor.</Say>
    <Connect>
        <Stream url="{protocol}://{host}/twilio/stream" />
    </Connect>
</Response>
"""
    return Response(content=twiml, media_type="application/xml")


@router.websocket("/twilio/stream")
async def twilio_stream(twilio_ws: WebSocket):
    """
    WebSocket endpoint handling the live call stream from Twilio.
    Establishes a connection to ElevenLabs Conversational AI WebSocket.
    """
    await twilio_ws.accept()
    print("Twilio call connected to media stream WebSocket!")
    
    agent_id = settings.ELEVENLABS_AGENT_ID
    if not agent_id:
        print("Error: ELEVENLABS_AGENT_ID is not configured in environment.")
        # Close connection gracefully
        await twilio_ws.close()
        return

    # ElevenLabs Conversational AI WebSocket URL
    el_url = f"wss://api.elevenlabs.io/v1/convai/conversation?agent_id={agent_id}"
    headers = {}
    if settings.ELEVENLABS_API_KEY:
        headers["xi-api-key"] = settings.ELEVENLABS_API_KEY

    try:
        # Establish connection with ElevenLabs API (robust compatibility for websockets v13/v14/v15+)
        import inspect
        connect_kwargs = {}
        if "additional_headers" in inspect.signature(websockets.connect).parameters:
            connect_kwargs["additional_headers"] = headers
        else:
            connect_kwargs["extra_headers"] = headers

        async with websockets.connect(el_url, **connect_kwargs) as el_ws:
            print("Successfully bridged connection to ElevenLabs Conversational AI Agent.")
            
            # Send initialization payload to ElevenLabs (crucial for telephony: request ULAW at 8000Hz)
            init_msg = {
                "type": "conversation_initiation_client_data",
                "audio_output_format": {
                    "sample_rate": 8000,
                    "encoding": "ULAW",
                    "bits_per_sample": 8
                }
            }
            await el_ws.send(json.dumps(init_msg))
            print("Sent conversation initiation client data to ElevenLabs (8kHz ULAW).")
            
            stream_sid = None
            
            async def receive_from_twilio():
                nonlocal stream_sid
                try:
                    while True:
                        data = await twilio_ws.receive_text()
                        msg = json.loads(data)
                        
                        if msg["event"] == "start":
                            stream_sid = msg["start"]["streamSid"]
                            print(f"Twilio Call Stream active. SID: {stream_sid}")
                            
                        elif msg["event"] == "media":
                            # Inbound raw audio payload from caller
                            payload = msg["media"]["payload"]
                            
                            # Forward directly to ElevenLabs Conversational Agent
                            el_msg = {
                                "user_audio_chunk": payload
                            }
                            await el_ws.send(json.dumps(el_msg))
                            
                        elif msg["event"] == "stop":
                            print("Twilio Call Stream stopped.")
                            break
                except websockets.exceptions.ConnectionClosed:
                    print("Twilio closed stream connection.")
                except Exception as e:
                    print(f"Error reading from Twilio stream: {e}")
                finally:
                    # Cancel ElevenLabs WS
                    try:
                        await el_ws.close()
                    except:
                        pass

            async def receive_from_elevenlabs():
                try:
                    async for raw_msg in el_ws:
                        msg = json.loads(raw_msg)
                        
                        # Handle audio responses from ElevenLabs agent
                        if msg.get("type") == "audio" and "audio_event" in msg:
                            audio_base64 = msg["audio_event"].get("audio_base_64")
                            if audio_base64 and stream_sid:
                                # Send audio packet back to Twilio caller
                                twilio_msg = {
                                    "event": "media",
                                    "streamSid": stream_sid,
                                    "media": {
                                        "payload": audio_base64
                                    },
                                    "track": "outbound" # Must be outbound to stream audio to the listener
                                }
                                await twilio_ws.send_text(json.dumps(twilio_msg))
                                
                        elif msg.get("type") == "agent_response":
                            text = msg["agent_response_event"].get("agent_response", "")
                            if text:
                                print(f"[AI Phone Mentor]: {text}")
                                
                except websockets.exceptions.ConnectionClosed:
                    print("ElevenLabs closed conversational agent connection.")
                except Exception as e:
                    print(f"Error reading from ElevenLabs stream: {e}")
                finally:
                    # Cancel Twilio WS
                    try:
                        await twilio_ws.close()
                    except:
                        pass

            # Gather both tasks concurrently
            await asyncio.gather(receive_from_twilio(), receive_from_elevenlabs())
            
    except Exception as e:
        print(f"Failed to bridge Twilio call to ElevenLabs: {e}")
        try:
            await twilio_ws.close()
        except:
            pass


from app.models.schemas import CallRequest, CallResponse

@router.post("/twilio/call", response_model=CallResponse)
async def make_outbound_call(request: CallRequest):
    """
    Triggers an outbound call to the student's phone number.
    Connects the caller to the AI Wellness Mentor.
    """
    phone_number = request.phone_number.strip()
    if not phone_number:
        return CallResponse(status="error", message="Phone number cannot be empty.")
        
    # Check if Twilio API settings are available
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_PHONE_NUMBER:
        print("Twilio credentials not found. Running call in simulated environment.")
        return CallResponse(
            status="simulated",
            message=f"Simulation triggered: Call requested for {phone_number}. Configure TWILIO variables in .env to place real phone calls."
        )
        
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        
        host = settings.HOST_URL or "localhost:8000"
        protocol = "https" if "localhost" not in host else "http"
        voice_url = f"{protocol}://{host}/twilio/voice"
        
        call = client.calls.create(
            to=phone_number,
            from_=settings.TWILIO_PHONE_NUMBER,
            url=voice_url
        )
        
        return CallResponse(
            status="success",
            call_sid=call.sid,
            message=f"Outbound call initiated to {phone_number} successfully!"
        )
    except Exception as e:
        print(f"Twilio call creation failed: {e}")
        return CallResponse(
            status="error",
            message=f"Twilio Client error: {str(e)}"
        )

