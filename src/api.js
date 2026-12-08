export async function api(op, data, params={}) {
  const url='/api.php?'+new URLSearchParams({op,...params});
  const res=await fetch(url,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const body=await res.json();
  if (!res.ok) throw Error(body.error || 'Request failed.');
  return body;
}
