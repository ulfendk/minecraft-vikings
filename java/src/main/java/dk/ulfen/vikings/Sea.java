package dk.ulfen.vikings;

/**
 * The sea model: a line-for-line port of src/lib/sea.mjs (the Bedrock scripts run the
 * original). VikingGameTests.seaMatchesJs checks it against fixtures that file writes.
 * Units: blocks and ticks; yaw in degrees the Minecraft way (0 = south, +z; 90 = west).
 */
public final class Sea {
	private static final double DEG = Math.PI / 180;

	private Sea() {}

	/** The ship's numbers: top speed (blocks/tick), acceleration, turn rate (degrees/tick), rowed or sailed. */
	public record Spec(double top, double accel, double turn, boolean rowed, double reverse) {}

	/** A gun's place on the ship: blocks out to the side, up, and along (bow is negative). */
	public record Wind(double yaw, double strength) {}

	public record State(double yaw, double speed, double sail, double vy) {
		public static State initial(double yaw) {
			return new State(round(yaw), 0, 0, 0);
		}
	}

	/** Where the ship is; `ahead`/`astern`: land under the bow/stern, where she stops dead. */
	public record Env(boolean floating, boolean inWater, boolean grounded, boolean ahead, boolean astern, Wind wind) {
		public Env(boolean floating, boolean inWater, boolean grounded, Wind wind) {
			this(floating, inWater, grounded, false, false, wind);
		}
	}

	public record Step(State state, double vx, double vy, double vz) {}

	public static double round(double n) {
		return Math.round(n * 1e6) / 1e6;
	}

	public static Wind wind(long time) {
		double t = time % 7_200_000L;
		double yaw = ((((t / 72000) * 360 + 25 * Math.sin(t / 1900)) % 360) + 360) % 360;
		double strength = 0.8 + 0.2 * Math.sin(t / 1300) * Math.cos(t / 3100);
		return new Wind(round(yaw), round(strength));
	}

	public static double wrap(double a) {
		return ((((a + 180) % 360) + 360) % 360) - 180;
	}

	public static double pointOfSail(double yaw, double windYaw) {
		double off = Math.abs(wrap(yaw - windYaw));
		if (off <= 45) return 0.85 + (off / 45) * 0.15;
		if (off <= 110) return 1;
		return Math.max(0.2, 1 - ((off - 110) / 70) * 0.8);
	}

	/** One tick: fwd and side are -1, 0 or 1 (side 1 = left). */
	public static Step step(State s, int fwd, int side, Spec spec, Env env) {
		double yaw = s.yaw(), speed = s.speed(), sail = s.sail();
		double target;
		if (spec.rowed()) {
			sail = fwd > 0 ? 1 : fwd < 0 ? -spec.reverse() : 0;
			target = spec.top() * sail;
		} else {
			sail = Math.min(1, Math.max(0, sail + fwd * 0.02));
			Wind w = env.wind();
			target = spec.top() * sail * pointOfSail(yaw, w.yaw()) * w.strength();
			if (sail == 0 && fwd < 0) target = -spec.top() * spec.reverse();
		}
		if (env.grounded() && !env.floating()) target = 0;
		double accel = env.grounded() && !env.floating() ? 0.2 : spec.accel();
		speed += (target - speed) * accel;
		if (Math.abs(speed) < 0.0005 && target == 0) speed = 0;
		if ((env.ahead() && speed > 0) || (env.astern() && speed < 0)) speed = 0;
		double steer = 0.25 + 0.75 * Math.min(1, Math.abs(speed) / spec.top());
		yaw = wrap(yaw - side * spec.turn() * steer * (speed < 0 ? -1 : 1));
		double vy;
		if (env.inWater()) vy = Math.min(0.06, s.vy() + 0.02);
		else if (env.floating() || env.grounded()) vy = 0;
		else vy = Math.max(-0.6, s.vy() - 0.04);
		double vx = -Math.sin(yaw * DEG) * speed, vz = Math.cos(yaw * DEG) * speed;
		return new Step(new State(round(yaw), round(speed), round(sail), round(vy)), round(vx), round(vy), round(vz));
	}

	public static long kmh(double bpt) {
		return Math.round(Math.abs(bpt) * 72);
	}

	private static final String[] COMPASS = { "s", "sw", "w", "nw", "n", "ne", "e", "se" };

	public static String compass(double yaw) {
		return COMPASS[(int) (Math.round((((yaw % 360) + 360) % 360) / 45) % 8)];
	}

	public static double yawTo(double x0, double z0, double x1, double z1) {
		return round(Math.atan2(-(x1 - x0), z1 - z0) / DEG);
	}

	/** The points to feel for land at, ahead of (dir 1) or behind (dir -1) the ship (sea.mjs hullPoints). */
	public static java.util.List<double[]> hullPoints(double x, double y, double z, double yaw, double reach, int dir) {
		double fx = -Math.sin(yaw * DEG) * dir, fz = Math.cos(yaw * DEG) * dir;
		java.util.List<double[]> out = new java.util.ArrayList<>();
		for (double k : new double[] { 0.55, 1 }) for (double dy : new double[] { 0.3, 1.3 }) out.add(new double[] { x + fx * reach * k, y + dy, z + fz * reach * k });
		return out;
	}
}
