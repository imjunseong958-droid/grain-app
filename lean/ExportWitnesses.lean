import GrainAppProofs

open GrainAppProofs

private def boolJson (b : Bool) : String :=
  if b then "true" else "false"

private def layerName : AppLayer → String
  | .rpc => "rpc"
  | .bridge => "bridge"
  | .desktop => "desktop"
  | .ui => "ui"

private def depthJson (d : Nat) : String :=
  s!"\{\"input\":{d},\"clamped\":{clampTreeDepth d}}"

private def chebJson (d : Nat) : String :=
  s!"\{\"input\":{d},\"clamped\":{clampChebDegree d}}"

private def transportJson (t : String) : String :=
  s!"\{\"mode\":\"{t}\",\"valid\":{boolJson (isValidTransport t)}}"

private def ipcJson (ch : String) : String :=
  s!"\{\"channel\":\"{ch}\",\"allowed\":{boolJson (isAllowedIpcChannel ch)}}"

private def layerEdgeJson (pair : AppLayer × AppLayer) : String :=
  s!"\{\"from\":\"{layerName pair.1}\",\"to\":\"{layerName pair.2}\",\"allowed\":{boolJson (canLayerDependOn pair.1 pair.2)}}"

def main : IO Unit := do
  let depths := [0, 1, 5, 10, 42]
  let chebs := [0, 3, 4, 160, 256, 512]
  let transports := ["stdio", "unix", "tcp", "http"]
  let channels := [
    "grain:status",
    "grain:rpc",
    "grain:daemon:start",
    "grain:daemon:stop",
    "grain:git:inspect",
    "grain:workspace:defaults",
    "grain:workspace:pick",
    "shell:exec"
  ]
  let layers : List AppLayer := [.rpc, .bridge, .desktop, .ui]
  let edges : List (AppLayer × AppLayer) :=
    layers.flatMap (fun a => layers.map (fun b => (a, b)))
  let out :=
    "{\n" ++
    s!"  \"app_version_serial\": \"{appVersionSerial}\",\n" ++
    s!"  \"cli_target_serial\": \"{cliTargetSerial}\",\n" ++
    s!"  \"engine_target_serial\": \"{engineTargetSerial}\",\n" ++
    s!"  \"protocol_version\": \"{protocolVersion}\",\n" ++
    "  \"clamp_tree_depth\": [" ++ String.intercalate "," (depths.map depthJson) ++ "],\n" ++
    "  \"clamp_cheb_degree\": [" ++ String.intercalate "," (chebs.map chebJson) ++ "],\n" ++
    "  \"transports\": [" ++ String.intercalate "," (transports.map transportJson) ++ "],\n" ++
    "  \"ipc_channels\": [" ++ String.intercalate "," (channels.map ipcJson) ++ "],\n" ++
    "  \"layer_edges\": [" ++ String.intercalate "," (edges.map layerEdgeJson) ++ "]\n" ++
    "}\n"
  IO.print out
