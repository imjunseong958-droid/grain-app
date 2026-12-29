import assert from "node:assert/strict";
import test from "node:test";
import { GrainBridge, discoverGraindBinary } from "./index.js";

test("bridge connects to local graind when available", async (t) => {
  const graindBin = discoverGraindBinary();
  if (!graindBin) {
    t.skip("graind binary not built locally");
    return;
  }

  const bridge = new GrainBridge({
    graindBin,
    socketPath: "/tmp/graind-test-nonexistent.sock",
  });

  try {
    const status = await bridge.getStatus();
    assert.equal(status.appVersion, "grain-app-0016");
    assert.equal(status.protocol, "grain-rpc/0016");
    assert.equal(status.transport, "stdio");
    assert.equal(status.health?.status, "ok");
    assert.equal(status.health?.kv_cache_bytes, 0);
    assert.equal(status.health?.sgd_steps, 0);
    assert.equal(status.version?.version_serial, "grain-cog-0016");

    const plan = await bridge.callRpc<{ ok: boolean; suggested_queries: string[] }>(
      "research.plan",
      { goal: "Zero-SGD Path B audio ASR" },
    );
    assert.equal(plan.ok, true);
    assert.ok(plan.suggested_queries.length > 0);

    const verified = await bridge.callRpc<{ ok: boolean; passed: number; total: number }>(
      "grain.verify_all",
    );
    assert.equal(verified.ok, true);
    assert.equal(verified.passed, 87);
    assert.equal(verified.total, 87);

    const coreRet = await bridge.callRpc<{ ok: boolean; external_memory_promoted: boolean }>(
      "core.retrieve_specialize",
    );
    assert.equal(coreRet.ok, true);
    assert.equal(coreRet.external_memory_promoted, false);

    const cmp = await bridge.callRpc<{ ok: boolean; hot_swapped: boolean }>(
      "compiler.simd_hotswap",
      { elements: 8192 },
    );
    assert.equal(cmp.ok, true);
    assert.equal(cmp.hot_swapped, true);

    const realRsi = await bridge.callRpc<{ ok: boolean; adversarial_patch_rejected: boolean }>(
      "core.rsi_self_rewrite",
    );
    assert.equal(realRsi.ok, true);
    assert.equal(realRsi.adversarial_patch_rejected, true);

    const multiRsi = await bridge.callRpc<{ ok: boolean; kernels_discovered: number }>(
      "core.rsi_discover_and_apply",
    );
    assert.equal(multiRsi.ok, true);
    assert.ok(multiRsi.kernels_discovered >= 3);

    const artinRsi = await bridge.callRpc<{ ok: boolean; motzkin_artin_sos_exact: boolean }>(
      "core.rsi_artin_sos",
    );
    assert.equal(artinRsi.ok, true);
    assert.equal(artinRsi.motzkin_artin_sos_exact, true);

    const coreMM = await bridge.callRpc<{ ok: boolean; cross_modal_consistent: boolean }>(
      "core.multimodal_specialize",
    );
    assert.equal(coreMM.ok, true);
    assert.equal(coreMM.cross_modal_consistent, true);

    const w6Prover = await bridge.callRpc<{ ok: boolean }>("prover.egraph_lean_bench");
    assert.equal(w6Prover.ok, true);

    const w6Percept = await bridge.callRpc<{ ok: boolean }>("percept.se2_discocat_bench");
    assert.equal(w6Percept.ok, true);

    const w6Causal = await bridge.callRpc<{ ok: boolean }>("causal.zonotope_cyclic_bench");
    assert.equal(w6Causal.ok, true);

    const w7Percept = await bridge.callRpc<{ ok: boolean }>("percept.3d_ph_discocat_bench");
    assert.equal(w7Percept.ok, true);

    const w7Causal = await bridge.callRpc<{ ok: boolean }>("causal.taylor_zonotope_bench");
    assert.equal(w7Causal.ok, true);

    const w7Simd = await bridge.callRpc<{ ok: boolean }>("simd.2d_lifting_ntt_bench", {
      batch_images: 8,
      image_dim: 32,
      ntt_len: 256,
    });
    assert.equal(w7Simd.ok, true);

    const w8Percept = await bridge.callRpc<{ ok: boolean }>(
      "percept.multiobj_3d_quantifier_bench",
    );
    assert.equal(w8Percept.ok, true);

    const w8Causal = await bridge.callRpc<{ ok: boolean }>("causal.nonlinear_taylor_jet_bench");
    assert.equal(w8Causal.ok, true);

    const w8Simd = await bridge.callRpc<{ ok: boolean }>("simd.multiscale_rns_bench", {
      batch_images: 8,
      image_dim: 32,
      mat_dim: 16,
    });
    assert.equal(w8Simd.ok, true);

    const w9Percept = await bridge.callRpc<{ ok: boolean }>(
      "percept.three_obj_occluded_ltl_bench",
    );
    assert.equal(w9Percept.ok, true);

    const w9Causal = await bridge.callRpc<{ ok: boolean }>("causal.cbf_4d_taylor_jet_bench");
    assert.equal(w9Causal.ok, true);

    const w9Simd = await bridge.callRpc<{ ok: boolean }>("simd.3layer_rns_ntt_bench", {
      batch_images: 8,
      image_dim: 32,
      ntt_len: 64,
    });
    assert.equal(w9Simd.ok, true);

    const w10Percept = await bridge.callRpc<{ ok: boolean }>("percept.four_obj_occluded_mtl_bench");
    assert.equal(w10Percept.ok, true);

    const w10Causal = await bridge.callRpc<{ ok: boolean }>("causal.cbf_clf_6d_taylor_jet_bench");
    assert.equal(w10Causal.ok, true);

    const w10Simd = await bridge.callRpc<{ ok: boolean }>("simd.4layer_2d_rns_ntt_bench", {
      batch_images: 8,
      image_dim: 32,
      conv_ntt_dim: 16,
    });
    assert.equal(w10Simd.ok, true);

    const w11Percept = await bridge.callRpc<{ ok: boolean }>(
      "percept.four_frame_3d_tracking_stl_bench",
    );
    assert.equal(w11Percept.ok, true);

    const w11Causal = await bridge.callRpc<{ ok: boolean }>(
      "causal.obstacle_active_set_multi_cbf_bench",
    );
    assert.equal(w11Causal.ok, true);

    const w11Simd = await bridge.callRpc<{ ok: boolean }>("simd.winograd_batch_2d_ntt_bench", {
      winograd_batch: 8,
      winograd_dim: 32,
      ntt_batch: 2,
      ntt_dim: 16,
    });
    assert.equal(w11Simd.ok, true);
  } finally {
    await bridge.close();
  }
});
