import { errors } from '../i18n/errors';
export async function api(op, data, params = {}, signal) {
  const timeout = AbortSignal.timeout(op === 'movies' ? 33000 : 18000);
  const ar = document.documentElement.lang === 'ar';
  try {
    const res = await fetch('/api.php?' + new URLSearchParams({ op, ...params }), {
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
      ...(data === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          }),
    });
    const body = await res.json().catch(() => undefined);
    if (res.status === 401 && op !== 'login') window.dispatchEvent(new Event('expired'));
    if (!res.ok || body === undefined)
      throw Object.assign(
        new Error(
          ar
            ? errors[body?.code] || 'تعذّر إتمام الطلب'
            : body?.error || 'Service unavailable (' + res.status + ')',
        ),
        { status: res.status, code: body?.code },
      );
    if (op === 'room') {
      for (const item of [...body.nominees, ...body.tiedNominees, body.room, body.winner, body])
        if (item)
          for (const k of ['id', 'host', 'total', 'round_no', 'nominated_by', 'myVote'])
            if (item[k] != null) item[k] = Number(item[k]);
    }
    return body;
  } catch (e) {
    if (e.status || signal?.aborted) throw e;
    throw Object.assign(
      new Error(
        timeout.aborted
          ? ar
            ? 'انتهت مهلة الطلب'
            : 'Request timed out'
          : ar
            ? 'تعذّر الاتصال'
            : 'Connection failed',
      ),
      { status: 0 },
    );
  }
}
