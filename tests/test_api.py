import os,json,sys
from unittest.mock import patch,MagicMock
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import server
with patch.dict(os.environ,{'SYNAPSE_ENDPOINT':'http://127.0.0.1:11434/v1/chat/completions','SYNAPSE_MODEL':'mock'},clear=True):
 with patch.object(server,'build_opener') as op:
  op.return_value.open.return_value.__enter__.return_value.read.return_value=b'{"choices":[{"message":{"content":"ok"}}]}'
  for n in [1,3,41]:
   messages=[{'role':'assistant' if i%2 else 'user','content':'question '+str(i)} for i in range(n)]
   assert server.ask(json.dumps({'messages':messages}))=='ok'
   assert json.loads(op.return_value.open.call_args.args[0].data)['messages']==messages
  try:server.ask(json.dumps({'messages':[]}))
  except ValueError:pass
  else:raise AssertionError
print('PASS mock API requests, including multi-turn context, no network.')
