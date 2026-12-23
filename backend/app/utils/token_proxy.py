import httpx
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
async def token_validator(token: str = Depends(oauth2_scheme)):
    with httpx.Client() as client:
        resp=client.post(
            'http://fast_backend:7000/verify_token', 
            json={'token': token})
    if resp.status_code==401:
        raise HTTPException(status_code=401, detail="Invalid token")
    return resp.json()