import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The new app design does not ask for a bio or an occupation during onboarding,
 * so both become optional. Gender, date of birth and interests stay required.
 */
export class MakeBioAndOccupationOptional1797700000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE user_profiles ALTER COLUMN bio DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE user_profiles ALTER COLUMN occupation DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    /* ***** Rows saved without them get placeholders, so NOT NULL can be put back. ***** */
    await queryRunner.query(`UPDATE user_profiles SET bio = '' WHERE bio IS NULL`);
    await queryRunner.query(`UPDATE user_profiles SET occupation = '' WHERE occupation IS NULL`);
    await queryRunner.query(`ALTER TABLE user_profiles ALTER COLUMN bio SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE user_profiles ALTER COLUMN occupation SET NOT NULL`);
  }
}
