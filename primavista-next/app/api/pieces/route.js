import { pieceNames } from "../../../lib/exercise"

export function GET() {
  return Response.json(pieceNames())
}
