import { jest } from "@jest/globals";

const findGuestMock = jest.fn();

jest.unstable_mockModule("../models/inviteModel.js", () => ({
  findGuestByTokenAndCodeModel: findGuestMock,
}));

const { guestAuth } = await import("../middlewares/guestAuth.js");
const { ErrorHttp } = await import("../errors.js");

describe("guestAuth middleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    findGuestMock.mockReset();

    req = {
      params: {
        code: "ABC123",
      },
      cookies: {
        guest_ABC123: "valid-token",
      },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();
  });

  test("should return an authentication error if no token is provided", async () => {
    req.cookies = {};

    await guestAuth(req, res, next);

    expect(findGuestMock).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(ErrorHttp));
    expect(next.mock.calls[0][0]).toMatchObject({
      status: 401,
      message: "Connexion requise",
    });
    expect(res.status).not.toHaveBeenCalled();
  });

  test("should return an authentication error if no guest is found", async () => {
    findGuestMock.mockResolvedValue(null);

    await guestAuth(req, res, next);

    expect(findGuestMock).toHaveBeenCalledWith(
      "valid-token",
      "ABC123",
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(ErrorHttp));
    expect(next.mock.calls[0][0]).toMatchObject({
      status: 401,
      message: "Connexion requise",
    });
    expect(res.status).not.toHaveBeenCalled();
  });

  test("should authenticate the guest if a guest is found", async () => {
    const guest = {
      id: 42,
      guest_name: "Alex",
      playlist_id: 10,
    };

    findGuestMock.mockResolvedValue(guest);

    await guestAuth(req, res, next);

    expect(findGuestMock).toHaveBeenCalledWith(
      "valid-token",
      "ABC123",
    );

    expect(req.guest).toEqual(guest);
    expect(next).toHaveBeenCalledWith();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("should forward unexpected errors to the error middleware", async () => {
    const error = new Error("Database error");
    findGuestMock.mockRejectedValue(error);

    await guestAuth(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});