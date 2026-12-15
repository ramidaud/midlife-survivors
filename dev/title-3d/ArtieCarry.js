// Model-space two-bone IK layered over v07. Run restore before mixer evaluation
// (Three may skip identical keys), then apply before rendering the equipped pose.
window.createArtieCarry = function (root) {
  const T = THREE;
  const socket = root.getObjectByName('MugSocket');
  const wrist = socket.parent, elbow = wrist.parent, arm = elbow.parent;
  const joints = [arm, elbow, wrist], saved = joints.map(j => j.quaternion.clone());
  const upper = elbow.position.length(), lower = wrist.position.length();
  const inv = new T.Matrix4(), matrix = new T.Matrix4();
  const position = new T.Vector3(), source = new T.Vector3(), reach = new T.Vector3();
  const bend = new T.Vector3(), first = new T.Vector3(), second = new T.Vector3();
  const from = new T.Vector3(), turn = new T.Quaternion(), rotation = new T.Quaternion();
  const cup = new T.Quaternion(), angles = new T.Euler();
  const socketInverse = socket.quaternion.clone().invert();
  const baked = new Set(['Level-up', 'Jog', 'Sprint', 'Idle-Watch', 'Idle-Sip', 'Level-up-Pump', 'Level-up-Toast',
    'Show-Flex', 'Show-Aim', 'Show-Blow', 'Show-Shuffle',
    'Task-Pound', 'Task-Printer', 'Task-Water', 'Task-Snack', 'Task-Whiteboard', 'Task-Cooler']);
  let posed = false;

  function restore() {
    if (posed) joints.forEach((joint, i) => joint.quaternion.copy(saved[i]));
    posed = false;
  }

  // Keep the twist from the source clip as we aim each segment.
  function aim(joint, child, direction) {
    from.copy(child.position).normalize().applyQuaternion(joint.quaternion);
    direction.normalize().applyQuaternion(turn.copy(rotation).invert());
    joint.quaternion.premultiply(turn.setFromUnitVectors(from, direction));
    rotation.multiply(joint.quaternion);
  }

  function apply(clipName, jogWeight = 0) {
    restore();
    joints.forEach((joint, i) => saved[i].copy(joint.quaternion));
    posed = true;
    wrist.updateWorldMatrix(true, false);
    inv.copy(root.matrixWorld).invert();
    position.setFromMatrixPosition(arm.matrixWorld).applyMatrix4(inv);
    source.setFromMatrixPosition(wrist.matrixWorld).applyMatrix4(inv).sub(position);
    matrix.multiplyMatrices(inv, arm.parent.matrixWorld);
    rotation.setFromRotationMatrix(matrix.extractRotation(matrix));

    // These clips have wrist paths baked in Blender. Preserve its
    // reach and level the rim between samples without pulling the elbow down.
    if (clipName === 'Task-Water') return; // Pour with the baked rim angle.
    if (baked.has(clipName)) {
      rotation.multiply(arm.quaternion).multiply(elbow.quaternion);
      cup.copy(rotation).multiply(wrist.quaternion).multiply(socket.quaternion);
      angles.setFromQuaternion(cup, 'YXZ');
      // At his lips the handle turns sideways. Keep the baked drinking
      // angle there, and level the rim through the lift and recovery.
      if ((clipName === 'Idle-Sip' || clipName === 'Show-Blow') && angles.y > 1.53) return;
      cup.setFromEuler(angles.set(0, angles.y, 0, 'YXZ'));
      wrist.quaternion.copy(rotation.invert()).multiply(cup).multiply(socketInverse);
      return;
    }

    // Follow shoulder bob and retain some stride-driven reach. A down/out pole
    // keeps the elbow clear of the ribcage even at the extremes of the swing.
    reach.set(-.115 + source.x * .1, -.165 + .12 * (source.y + .41), .30 + .105 * source.z);
    const distance = Math.min(upper + lower - .001, reach.length());
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    reach.normalize();
    bend.set(-.42, -1, -.22);
    bend.addScaledVector(reach, -bend.dot(reach)).normalize();
    first.copy(reach).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)));
    second.copy(reach).multiplyScalar(distance).sub(first);
    aim(arm, elbow, first);
    aim(elbow, wrist, second);

    // Ease out of Walking IK as the mixer takes over the arm.
    if (jogWeight) {
      arm.quaternion.slerp(saved[0], jogWeight);
      elbow.quaternion.slerp(saved[1], jogWeight);
      rotation.setFromRotationMatrix(matrix).multiply(arm.quaternion).multiply(elbow.quaternion);
    }

    // Solve the hand from the rim, so the handle never slides through fingers.
    cup.setFromEuler(angles.set(-.018 + .09 * source.z, -.055 + .2 * source.x, .013, 'YXZ'));
    if (jogWeight) {
      angles.setFromQuaternion(turn.copy(rotation).multiply(saved[2]).multiply(socket.quaternion), 'YXZ');
      cup.slerp(turn.setFromEuler(angles.set(0, angles.y, 0, 'YXZ')), jogWeight);
    }
    wrist.quaternion.copy(rotation.invert()).multiply(cup).multiply(socketInverse);
  }
  return { restore, apply };
};
