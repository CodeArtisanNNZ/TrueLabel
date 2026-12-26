"""F24: the proposal's strict JSON output contract."""

from pydantic import BaseModel, ConfigDict, Field

from config import MAX_LABEL_TEXT_LENGTH


class OcrResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    text: str = Field(max_length=MAX_LABEL_TEXT_LENGTH)
    confidence: float = Field(ge=0.0, le=100.0, allow_inf_nan=False)
